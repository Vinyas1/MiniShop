from django.contrib.auth.models import User
from django.test import TestCase
from decimal import Decimal
from rest_framework.test import APIClient
from .models import Product, CartItem, Order, OrderItem

class MiniShopAPITests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='alice', password='secure-password-123')
        self.other = User.objects.create_user(username='bob', password='secure-password-123')
        self.product = Product.objects.create(name='Tea', price='25.00', description='Tea')
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_health(self):
        self.assertEqual(self.client.get('/health/').status_code, 200)

    def test_products(self):
        response = self.client.get('/api/products/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_cart_crud_and_increment(self):
        payload = {'product': self.product.id, 'quantity': 2}
        response = self.client.post('/api/cart/add/', payload, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.client.post('/api/cart/add/', payload, format='json').data['quantity'], 4)
        item_id = CartItem.objects.get(user=self.user).id
        self.assertEqual(self.client.put(f'/api/cart/update/{item_id}/', {'quantity': 3}, format='json').data['quantity'], 3)
        self.assertEqual(self.client.delete(f'/api/cart/{item_id}/').status_code, 204)
        self.assertFalse(CartItem.objects.filter(user=self.user).exists())

    def test_reject_invalid_quantity_and_product(self):
        self.assertEqual(self.client.post('/api/cart/add/', {'product': self.product.id, 'quantity': 0}, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/cart/add/', {'product': 9999, 'quantity': 1}, format='json').status_code, 404)

    def test_cart_isolation(self):
        item = CartItem.objects.create(user=self.other, product=self.product)
        self.assertEqual(len(self.client.get('/api/cart/').data), 0)
        self.assertEqual(self.client.delete(f'/api/cart/{item.id}/').status_code, 404)
        self.assertEqual(self.client.put(f'/api/cart/update/{item.id}/', {'quantity': 2}, format='json').status_code, 404)

    def test_anonymous_cart_denied(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get('/api/cart/').status_code, 401)

    def test_registration_and_login(self):
        self.client.force_authenticate(user=None)
        self.client.credentials()

        response = self.client.post(
            '/api/register/',
            {
                'username': 'newuser',
                'email': 'n@example.com',
                'password': 'good-password-123'
            },
            format='json'
        )

        self.assertEqual(response.status_code, 201)

        result = self.client.post(
            '/api/login/',
            {
                'username': 'newuser',
                'password': 'good-password-123'
            },
            format='json'
        )

        self.assertEqual(result.status_code, 200)
        self.assertIn('access', result.data)

    def test_checkout_success(self):
        CartItem.objects.create(
            user=self.user,
            product=self.product,
            quantity=2
        )

        response = self.client.post(
            "/api/checkout/",
            {
                "full_name": "Alice",
                "address": "123 Main Street",
                "phone": "9876543210"
            },
            format="json"
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(OrderItem.objects.count(), 1)

        self.assertEqual(
            Order.objects.first().total_amount,
            Decimal(str(self.product.price)) * 2

        )

        self.assertEqual(
            Order.objects.first().payment_method,
            "COD"
        )

        self.assertFalse(
            CartItem.objects.filter(user=self.user).exists()
        )

    def test_checkout_empty_cart(self):
        response = self.client.post(
            "/api/checkout/",
            {
                "full_name": "Alice",
                "address": "123 Main Street",
                "phone": "9876543210"
            },
            format="json"
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_checkout_requires_login(self):
        self.client.force_authenticate(user=None)
        self.client.credentials()

        response = self.client.post(
            "/api/checkout/",
            {
                "full_name": "Alice",
                "address": "123 Main Street",
                "phone": "9876543210"
            },
            format="json"
        )

        self.assertEqual(response.status_code, 401)