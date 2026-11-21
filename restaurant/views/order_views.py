from django.db import transaction
from django.db.models import Q
from drf_yasg.utils import swagger_auto_schema
from rest_framework import viewsets, status, serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404
from restaurant.models import Order, OrderItem
from restaurant.serializers import OrderSerializer, OrderItemSerializer, OrderItemFilterSerializer, OrderCheckSerializer
from django_filters import rest_framework as django_filters
from restaurant.filters import OrderFilter
from rest_framework import filters
from rest_framework.decorators import action
from restaurant.permissions import IsOrderOwnerOrEmployee,IsOrderItemOwnerOrEmployee
from restaurant.services import recalculate_order


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.none()
    serializer_class = OrderSerializer

    permission_classes = [IsAuthenticated,IsOrderOwnerOrEmployee]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = OrderFilter
    search_fields = ["restaurant__name","table__name","total_price"]

    def perform_create(self, serializer):
        user = self.request.user
        restaurant = serializer.validated_data['restaurant']
        table = serializer.validated_data['table']

        is_owner = restaurant.user == user

        is_employee = restaurant.employees.filter(
            user=user,
            status=True
        ).exists()

        if not (is_owner or is_employee):
            raise serializers.ValidationError({
                'restaurant': "Siz bu restoranga order yarata olmaysiz."
            })

        if table.restaurant_id != restaurant.id:
            raise serializers.ValidationError({
                'table': "Bu stol tanlangan restoranga tegishli emas."
            })

        serializer.save(created_by=user)






    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Order.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Order.objects.none()

        return Order.objects.filter(
            Q(restaurant__user=user) |
            Q(
                restaurant__employees__user=user,
                restaurant__employees__status=True
            )
        ).distinct()

    @action(detail=False,methods=["get"])
    def statistics(self, request):
        queryset = self.filter_queryset(self.get_queryset())
        total_orders_count = queryset.count()
        active_orders_count = queryset.filter(complete=False).count()
        completed_orders_count = queryset.filter(complete=True).count()
        return Response({
            'total_orders_count':total_orders_count,
            'active_orders_count':active_orders_count,
            'completed_orders_count':completed_orders_count,
        })



class OrderItemViewSet(viewsets.ModelViewSet):
    queryset = OrderItem.objects.none()
    serializer_class = OrderItemSerializer
    permission_classes = [IsAuthenticated,IsOrderItemOwnerOrEmployee]


    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return OrderItem.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return OrderItem.objects.none()

        return OrderItem.objects.filter(
            Q(order__restaurant__user=user)|
            Q(
                order__restaurant__employees__user=user,
                order__restaurant__employees__status=True
            )
        ).distinct()


    @transaction.atomic
    def perform_create(self, serializer):
        user = self.request.user
        order = serializer.validated_data['order']

        is_owner = order.restaurant.user == user

        is_employee = order.restaurant.employees.filter(
            user=user,
            status=True
        ).exists()

        if not (is_owner or is_employee):
            raise serializers.ValidationError(
                "Siz bu Orderga mahsulot qo'sha olmaysiz."
            )

        order_item = serializer.save(created_by=user)
        recalculate_order(order_item.order)

    @transaction.atomic
    def perform_update(self, serializer):
        order_item = serializer.save()
        recalculate_order(order_item.order)

    @transaction.atomic
    def perform_destroy(self, instance):
        order = instance.order
        instance.delete()
        recalculate_order(order)


class OrderItems(APIView):
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(query_serializer=OrderItemFilterSerializer)
    def get(self, request):
        restaurant_id = request.query_params.get('restaurant')
        table_id = request.query_params.get('table')

        if not restaurant_id or not table_id:
            return Response(
                {"detail": "Restaurant va table parametrlari talab qilinadi."},
                status=400
            )

        order = Order.objects.filter(
            Q(restaurant__user=request.user) |
            Q(
                restaurant__employees__user=request.user,
                restaurant__employees__status=True
            ),
            restaurant_id=restaurant_id,
            table_id=table_id,
            complete=False
        ).distinct().first()

        if not order:
            return Response([], status=200)

        order_items = order.items.all()
        serializer = OrderItemSerializer(order_items, many=True)
        return Response(serializer.data)


class OrderCheck(APIView):
    permission_classes = [IsAuthenticated]

    @swagger_auto_schema(query_serializer=OrderCheckSerializer)
    def get(self, request):
        order_id = request.query_params.get('order')

        order = get_object_or_404(
            Order.objects.filter(
                Q(restaurant__user=request.user) |
                Q(
                    restaurant__employees__user=request.user,
                    restaurant__employees__status=True
                )
            ).distinct(),
            id=order_id
        )

        order_serializer = OrderSerializer(order)
        order_items = order.items.all()
        order_items_serializer = OrderItemSerializer(
            order_items,
            many=True
        )

        data = {
            'order': order_serializer.data,
            'order_items_serializer': order_items_serializer.data
        }

        return Response(data, status=status.HTTP_200_OK)