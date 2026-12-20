
from django.db import transaction
from django.shortcuts import get_object_or_404
from restaurant.permissions import IsAddToOrderView
from drf_yasg.utils import swagger_auto_schema
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from restaurant.models import Restaurant, Table, Product, Order, OrderItem
from restaurant.serializers import (
    AddToOrderInputSerializer,
    OrderItemSerializer,
    OrderSerializer,
    OrderItemFilterSerializer,
)
from restaurant.services import recalculate_order


def validate_quantity(value):
    if isinstance(value, bool):
        return None

    try:
        quantity = int(value)
    except (TypeError, ValueError):
        return None

    if str(value).strip() != str(quantity) or quantity <= 0:
        return None

    return quantity


class AddToOrderView(APIView):
    permission_classes = [IsAuthenticated,IsAddToOrderView]

    @swagger_auto_schema(request_body=AddToOrderInputSerializer)
    @transaction.atomic
    def post(self, request):
        restaurant_id = request.data.get("restaurant")
        table_id = request.data.get("table")
        product_id = request.data.get("product")

        if not all([restaurant_id, table_id, product_id]):
            return Response(
                {"error": "Restaurant, table va product ID talab qilinadi."},
                status=status.HTTP_400_BAD_REQUEST
            )

        quantity = validate_quantity(request.data.get("quantity", 1))

        if quantity is None:
            return Response(
                {"error": "Quantity musbat butun son bo'lishi kerak."},
                status=status.HTTP_400_BAD_REQUEST
            )

        restaurant = get_object_or_404(
            Restaurant,
            id=restaurant_id
        )

        table = get_object_or_404(
            Table.objects.select_for_update(),
            id=table_id,
            restaurant=restaurant
        )

        product = get_object_or_404(
            Product,
            id=product_id,
            restaurant=restaurant
        )

        order, _ = Order.objects.get_or_create(
            restaurant=restaurant,
            table=table,
            complete=False,
            created_by=request.user,
        )

        order_item, item_created = OrderItem.objects.get_or_create(
            order=order,
            product=product,
            defaults={
                "quantity": quantity,
                "price": product.price,
                "total_price": quantity * product.price
            },
            created_by=request.user,
        )

        if not item_created:
            order_item.quantity += quantity
            order_item.total_price = (
                order_item.quantity * order_item.price
            )
            order_item.save(
                update_fields=["quantity", "total_price"]
            )

        table.status = True
        table.save(update_fields=["status"])

        recalculate_order(order)

        return Response(
            {
                "message": "Mahsulot orderga qo'shildi.",
                "order": OrderSerializer(order).data
            },
            status=status.HTTP_200_OK
        )


class RemoveToOrderView(APIView):
    permission_classes = [IsAuthenticated,IsAddToOrderView]

    @swagger_auto_schema(request_body=AddToOrderInputSerializer)
    @transaction.atomic
    def post(self, request):
        restaurant_id = request.data.get("restaurant")
        table_id = request.data.get("table")
        product_id = request.data.get("product")

        if not all([restaurant_id, table_id, product_id]):
            return Response(
                {"error": "Restaurant, table va product ID talab qilinadi."},
                status=status.HTTP_400_BAD_REQUEST
            )

        quantity = validate_quantity(request.data.get("quantity", 1))

        if quantity is None:
            return Response(
                {"error": "Quantity musbat butun son bo'lishi kerak."},
                status=status.HTTP_400_BAD_REQUEST
            )

        restaurant = get_object_or_404(
            Restaurant,
            id=restaurant_id,
        )

        table = get_object_or_404(
            Table.objects.select_for_update(),
            id=table_id,
            restaurant=restaurant
        )

        product = get_object_or_404(
            Product,
            id=product_id,
            restaurant=restaurant
        )

        order = get_object_or_404(
            Order.objects.select_for_update(),
            restaurant=restaurant,
            table=table,
            complete=False
        )

        order_item = get_object_or_404(
            OrderItem.objects.select_for_update(),
            order=order,
            product=product
        )

        if order_item.quantity <= quantity:
            order_item.delete()
            message = "Mahsulot orderdan to'liq olib tashlandi."
        else:
            order_item.quantity -= quantity
            order_item.total_price = (
                order_item.quantity * order_item.price
            )
            order_item.save(
                update_fields=["quantity", "total_price"]
            )
            message = "Mahsulot miqdori kamaytirildi."

        recalculate_order(order)

        if not order.items.exists():
            table.status = False
            table.save(update_fields=["status"])

        return Response(
            {
                "message": message,
                "order": OrderSerializer(order).data
            },
            status=status.HTTP_200_OK
        )


class OrderConfirm(APIView):
    permission_classes = [IsAuthenticated,IsAddToOrderView]

    @transaction.atomic
    @swagger_auto_schema(query_serializer=OrderItemFilterSerializer)
    def post(self, request):
        restaurant_id = request.query_params.get("restaurant")
        table_id = request.query_params.get("table")

        if not restaurant_id or not table_id:
            return Response(
                {"error": "Restaurant va table ID talab qilinadi."},
                status=status.HTTP_400_BAD_REQUEST
            )

        restaurant = get_object_or_404(
            Restaurant,
            id=restaurant_id
        )

        table = get_object_or_404(
            Table.objects.select_for_update(),
            id=table_id,
            restaurant=restaurant
        )

        order = get_object_or_404(
            Order.objects.select_for_update(),
            restaurant=restaurant,
            table=table,
            complete=False
        )

        if not order.items.exists():
            return Response(
                {"error": "Bo'sh orderni tasdiqlab bo'lmaydi."},
                status=status.HTTP_400_BAD_REQUEST
            )

        recalculate_order(order)

        order.complete = True
        order.save(update_fields=["complete"])

        ticket = order.kitchen_tickets.filter(
            is_active=True
        )
        ticket.is_active = False
        ticket.save(update_fields=["is_active"])

        table.status = False
        table.save(update_fields=["status"])

        order_items_serializer = OrderItemSerializer(
            order.items.all(),
            many=True
        )

        order_serializer = OrderSerializer(order)

        return Response(
            {
                "message": "Order muvaffaqiyatli tasdiqlandi.",
                "order": order_serializer.data,
                "order_items_serializer": order_items_serializer.data
            },
            status=status.HTTP_200_OK
        )
