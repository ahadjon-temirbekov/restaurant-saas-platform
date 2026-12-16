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
        user = getattr(request, "user", None)

        if restaurant is None or not request.user.is_authenticated:
            raise serializers.ValidationError("Bu amal uchun autentifikatsiya talab qilinadi.")

        if restaurant is None:
            raise serializers.ValidationError("Restoran ko‘rsatilmagan.")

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

    def validate(self, attrs):
        request = self.context.get("request")

        if not request or not request.user.is_authenticated:
            raise serializers.ValidationError(
                "Autentifikatsiyadan o'tish talab qilinadi."
            )

        restaurant = attrs.get("restaurant", self.instance.restaurant if self.instance else None)
        category = attrs.get("category", self.instance.category if self.instance else None)

        if restaurant is None:
            raise serializers.ValidationError({
                'restaurant': "Restaurant tanlanishi kerak."
            })

        if restaurant.user_id != request.user.id:
            raise serializers.ValidationError({
                'restaurant': "Bu restoran sizga tegishli emas."
            })

        if category and category.restaurant_id != restaurant.id:
            raise serializers.ValidationError({
                'category': "Kategoriya tanlangan restoranga tegishli emas."
            })

        return attrs

    def validate_price(self, price):
        if price < 0:
            raise serializers.ValidationError("narx 0 dan katta bolishi kere")
        
        return price

