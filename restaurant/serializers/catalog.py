from rest_framework import serializers
from restaurant.models import Product,Category


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class ProductSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True)
    class Meta:
        model = Product
        fields = [
            'id',
            'restaurant',
            'restaurant_name',
            'category',
            'category_name',
            'image',
            'name',
            'description',
            'price',
            'created_at',
            'updated_at',
        ]
