from rest_framework import serializers
from restaurant.models import KitchenTicket,KitchenTicketItem


class KitchenTicketSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source="restaurant.name",read_only=True)
    created_by_name = serializers.CharField(source="created_by.first_name",read_only=True)
    order_table = serializers.CharField(source="order.table.name",read_only=True)
    class Meta:
        model = KitchenTicket
        fields = [
            "id",
            "restaurant",
            "restaurant_name",
            "order",
            "order_table",
            "created_by",
            "created_by_name",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_by",
            "created_at",
            "updated_at",
        ]


class KitchenTicketItemSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.CharField(source="restaurant.name",read_only=True)
    product_name = serializers.CharField(source="product.name",read_only=True)
    accepted_by_name = serializers.CharField(source="accepted_by.first_name",read_only=True)
    class Meta:
        model = KitchenTicketItem
        fields = [
            "id",
            "restaurant",
            "restaurant_name",
            "ticket",
            "order_item",
            "product",
            "product_name",
            "quantity",
            "status",
            "accepted_by",
            "accepted_by_name",
            "created_at",
            "updated_at",
            "ready_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
            "ready_at",
            "accepted_by",
        ]