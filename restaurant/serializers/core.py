from rest_framework import serializers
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
