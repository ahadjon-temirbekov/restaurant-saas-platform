from rest_framework import serializers
from restaurant.models import Product,Category


class CategorySerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    class Meta:
        model = Category
        fields = [
            'id',
            'restaurant',
            'restaurant_name',
            'name',
            'created_at',
            'updated_at',
        ]

    def validate_restaurant(self,restaurant):
        request = self.context.get('request')
        if restaurant is None or not request.user.is_authenticated:
            raise serializers.ValidationError("Bu amal uchun autentifikatsiya talab qilinadi.")

        if restaurant.user_id != request.user.id:
            raise serializers.ValidationError("Faqat o'z restoraningizga kategoriya qo'sha olasiz.")

        return restaurant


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
