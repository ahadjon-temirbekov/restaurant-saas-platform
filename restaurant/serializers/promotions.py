from rest_framework import serializers
from restaurant.models import FlashSale


class FlashSaleSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    class Meta:
        model = FlashSale
        fields = [
            'id',
            'restaurant',
            'restaurant_name',
            'title',
            'discount_percent',
            'min_order_amount',
            'start_time',
            'end_time',
            'active',
        ]
