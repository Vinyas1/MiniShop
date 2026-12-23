from django.urls import path 
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import ProductListView, RegisterView, AddToCartView, CartListView, CartDeleteView, UpdateCartQuantityView, CheckoutView 
urlpatterns = [
    path("products/", ProductListView.as_view()), path("register/", RegisterView.as_view()),
    path("login/", TokenObtainPairView.as_view()), path("token/refresh/", TokenRefreshView.as_view()),
    path("cart/add/", AddToCartView.as_view()), path("cart/", CartListView.as_view()),
    path("cart/update/<int:pk>/", UpdateCartQuantityView.as_view()), path("cart/<int:pk>/", CartDeleteView.as_view()),
    path("checkout/", CheckoutView.as_view()),
]
