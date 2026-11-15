from django.db import transaction
from drf_yasg.utils import swagger_auto_schema
from rest_framework import viewsets, status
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

from restaurant.services import recalculate_order


class OrderViewSet(viewsets.ModelViewSet):
    queryset = Order.objects.all()
    serializer_class = OrderSerializer

    permission_classes = [IsAuthenticated,]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = OrderFilter
    search_fields = ["restaurant__name","table__name","total_price"]


    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Order.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Order.objects.none()

        return Order.objects.filter(restaurant__user=user)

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
    queryset = OrderItem.objects.all()
    serializer_class = OrderItemSerializer
    permission_classes = [IsAuthenticated,]


    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return OrderItem.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return OrderItem.objects.none()

        return OrderItem.objects.filter(order__restaurant__user=user)
    @transaction.atomic
    def perform_create(self, serializer):
        order_item = serializer.save(created_by=self.request.user)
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
    permission_classes = [IsAuthenticated,]
    @swagger_auto_schema(query_serializer=OrderItemFilterSerializer)
    def get(self,request):
        restaurant_id = request.query_params.get('restaurant')
        table_id = request.query_params.get('table')

        if not restaurant_id or not table_id:
            return Response({"detail": "Restaurant va table parametrlari talab qilinadi."}, status=400)

        order = Order.objects.filter(
            restaurant__user=request.user,
            restaurant_id=restaurant_id,
            table_id=table_id,
            complete=False
        ).first()

        if not order:
            return Response([], status=200)
        
        order_items = order.items.all()
        serializer = OrderItemSerializer(order_items, many=True)
        return Response(serializer.data)



class OrderCheck(APIView):
    permission_classes = [IsAuthenticated,]
    @swagger_auto_schema(query_serializer=OrderCheckSerializer)
    def get(self,request):
        user = self.request.user
        order_id = request.query_params.get('order')
        order = get_object_or_404(Order,id=order_id)
        if order.restaurant.user != user:
            return Response({
                "message":"Permission Denied"
            },status.HTTP_403_FORBIDDEN)
        order_serializer = OrderSerializer(order)
        order_items = order.items.all()
        order_items_serializer = OrderItemSerializer(order_items, many=True)
        data = {
            'order':order_serializer.data,
            'order_items_serializer':order_items_serializer.data
        }
        return Response(data,status.HTTP_200_OK)