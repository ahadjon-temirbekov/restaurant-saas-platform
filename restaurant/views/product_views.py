from django.db.models import Q
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from restaurant.permissions import IsCategoryOwner,IsProductOwner
from restaurant.filters import CategoryFilter,ProductFilter
from restaurant.models import Product, Category
from restaurant.serializers import ProductSerializer,CategorySerializer
from rest_framework.parsers import MultiPartParser,FormParser,JSONParser
from django_filters import rest_framework as django_filters
from rest_framework import filters

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    permission_classes = [IsAuthenticated,IsCategoryOwner]
    filter_backends = (django_filters.DjangoFilterBackend, filters.SearchFilter)
    filterset_class = CategoryFilter
    search_fields = ["name"]


    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Category.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Category.objects.none()

        return Category.objects.filter(
            Q(restaurant__user=user) |
            Q(
                restaurant__employees__user=user,
                restaurant__employees__status=True,
            )
        ).distinct()

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    parser_classes = [MultiPartParser, FormParser,JSONParser]
    permission_classes = [IsAuthenticated,IsProductOwner]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = ProductFilter
    search_fields = ["restaurant__name","category_name","name","description","price"]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Product.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Product.objects.none()

        return Product.objects.filter(
            Q(restaurant__user=user) |
            Q(
                restaurant__employees__user=user,
                restaurant__employees__status=True,
            )
        ).distinct()

    def list(self, request, *args, **kwargs):
        category = request.query_params.get('category', None)
        restaurant = request.query_params.get('restaurant', None)
        if category and restaurant:
            products = Product.objects.filter(category=category, restaurant=restaurant)
            page = self.paginate_queryset(products)
            serializer = ProductSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        return super().list(request, *args, **kwargs)