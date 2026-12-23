from django.contrib.auth.models import User
from decimal import Decimal
from django.db import transaction, IntegrityError, OperationalError
from django.db.models import F
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .models import Product, CartItem, Order, OrderItem
from .serializers import ProductSerializer, RegisterSerializer, CartItemSerializer, CartDisplaySerializer ,CheckoutSerializer, OrderSerializer

class ProductListView(generics.ListAPIView):
    queryset = Product.objects.all().order_by("id")
    serializer_class = ProductSerializer
    permission_classes = [IsAuthenticated]

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer

class AddToCartView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        product_id = request.data.get("product")
        quantity = request.data.get("quantity", 1)
        if not isinstance(product_id, int) or isinstance(product_id, bool):
            return Response({"error": "Product ID must be an integer."}, status=status.HTTP_400_BAD_REQUEST)
        if not isinstance(quantity, int) or isinstance(quantity, bool) or quantity < 1:
            return Response({"error": "Quantity must be a positive integer."}, status=status.HTTP_400_BAD_REQUEST)
        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return Response({"error": "Product not found."}, status=status.HTTP_404_NOT_FOUND)
        # Database-side increment prevents lost updates for existing cart rows.
        # SQLite permits only one writer at a time; retry transient lock conflicts.
        import time
        for attempt in range(3):
            try:
                with transaction.atomic():
                    item, created = CartItem.objects.get_or_create(
                        user=request.user, product=product, defaults={"quantity": quantity})
                    if not created:
                        CartItem.objects.filter(pk=item.pk).update(quantity=F("quantity") + quantity)
                        item.refresh_from_db()
                break
            except (IntegrityError, OperationalError):
                if attempt == 2:
                    return Response({"error": "Cart is busy. Please retry."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
                time.sleep(0.1 * (attempt + 1))
        return Response(CartDisplaySerializer(item).data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

class CartListView(generics.ListAPIView):
    serializer_class = CartDisplaySerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        return CartItem.objects.filter(user=self.request.user).select_related("product").order_by("id")

class CartDeleteView(generics.DestroyAPIView):
    serializer_class = CartItemSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self): return CartItem.objects.filter(user=self.request.user)

class UpdateCartQuantityView(APIView):
    permission_classes = [IsAuthenticated]
    def put(self, request, pk):
        try:
            item = CartItem.objects.get(id=pk, user=request.user)
        except CartItem.DoesNotExist:
            return Response({"error": "Cart item not found."}, status=status.HTTP_404_NOT_FOUND)
        quantity = request.data.get("quantity")
        if not isinstance(quantity, int) or isinstance(quantity, bool):
            return Response({"error": "Quantity must be an integer."}, status=status.HTTP_400_BAD_REQUEST)
        if quantity < 1:
            return Response({"error": "Quantity must be at least 1."}, status=status.HTTP_400_BAD_REQUEST)
        item.quantity = quantity
        item.save(update_fields=["quantity"])
        return Response(CartDisplaySerializer(item).data, status=status.HTTP_200_OK)

class CheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            cart_items = list(
                CartItem.objects.filter(
                    user=request.user
                ).select_related("product")
            )

            if not cart_items:
                return Response(
                    {"error": "Your cart is empty."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            total = sum(
                (
                    item.product.price * item.quantity
                    for item in cart_items
                ),
                start=Decimal("0.00")
            )

            order = Order.objects.create(
                user=request.user,
                full_name=serializer.validated_data["full_name"],
                address=serializer.validated_data["address"],
                phone=serializer.validated_data["phone"],
                total_amount=total,
                payment_method="COD"
            )

            for item in cart_items:
                OrderItem.objects.create(
                    order=order,
                    product=item.product,
                    quantity=item.quantity,
                    price=item.product.price
                )

            CartItem.objects.filter(user=request.user).delete()

        return Response(
            OrderSerializer(order).data,
            status=status.HTTP_201_CREATED
        )
