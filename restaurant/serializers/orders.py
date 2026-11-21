from rest_framework import serializers
from restaurant.models import OrderItem,Order

class OrderSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source='restaurant.name', read_only=True)
    table_name = serializers.CharField(source='table.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)

    flash_sale_title = serializers.CharField(read_only=True)
    discount_amount = serializers.IntegerField(read_only=True)
    final_price = serializers.IntegerField(read_only=True)
    class Meta:
        model = Order
        fields = [
            'id',
            'restaurant',
            'restaurant_name',
            'table',
            'table_name',
            'created_by',
            'created_by_name',
            'complete',
            'total_price',
            'flash_sale_title',
            'discount_amount',
            'final_price',
            'created',
            'updated',
        ]


class OrderItemSerializer(serializers.ModelSerializer):
    product_name = serializers.CharField(source='product.name', read_only=True)
    created_by_name = serializers.CharField(source='created_by.username', read_only=True)

    class Meta:
        model = OrderItem
        fields = [
            'id',
            'order',
            'product',
            'product_name',
            'created_by',
            'created_by_name',
            'quantity',
            'price',
            'total_price',
            'created',
            'updated',
        ]
        read_only_fields = [
            'id',
            'product_name',
            'total_price',
            'created',
            'updated',
        ]

    def validate_order(self, value):
        if self.instance and self.instance.order_id != value.id:
            raise serializers.ValidationError(
                "OrderItem boshqa Orderga ko'chirilishi mumkin emas."
            )
        return value


class AddToOrderInputSerializer(serializers.Serializer):
    restaurant = serializers.IntegerField(help_text="Restaurant ID")
    table = serializers.IntegerField(help_text="Table ID")
    product = serializers.IntegerField(help_text="Product ID")
    quantity = serializers.IntegerField(default=1, required=False, help_text="Mahsulot soni")


class OrderItemFilterSerializer(serializers.Serializer):
    restaurant = serializers.IntegerField(required=True, help_text="Restoran ID si")
    table = serializers.IntegerField(required=True, help_text="Stol ID si")


class OrderCheckSerializer(serializers.Serializer):
    order = serializers.IntegerField(required=False, help_text="Order ID")

