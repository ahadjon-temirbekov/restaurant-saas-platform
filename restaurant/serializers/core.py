from rest_framework import serializers

from models import Restaurant
from restaurant.models import Restaurant,Table

class RestaurantSerializer(serializers.ModelSerializer):
    class Meta:
        model = Restaurant
        fields = '__all__'

class MyRestaurantSerializer(RestaurantSerializer):
    role = serializers.SerializerMethodField()

    def get_role(self, obj):
        print(obj.employees.all())

        user = self.context['request'].user

        if obj.user_id == user.id:
            return "OWNER"

        if obj.employees.filter(user=user,status=True).exists():
            return "EMPLOYEE"

        return None

class TableSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    class Meta:
        model = Table
        fields = [
            'id',
            'restaurant',
            'restaurant_name',
            'name',
            'status',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['status']

    def validate_restaurant(self, restaurant):
        request = self.context.get("request")
        user = getattr(request, "user", None)

        if not user or not user.is_authenticated:
            raise serializers.ValidationError("Tizimga kirish talab etiladi.")

        if restaurant is None:
            raise serializers.ValidationError("Restoran ko‘rsatilmagan.")

        if restaurant.user_id != user.id:
            raise serializers.ValidationError("Bu restoran sizga tegishli emas.")

        return restaurant