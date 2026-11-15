from django.shortcuts import get_object_or_404
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from restaurant.filters import FlashSaleFilter
from restaurant.models import FlashSale, Restaurant
from restaurant.serializers import FlashSaleSerializer
from django_filters import rest_framework as django_filters
from rest_framework import filters
from rest_framework.exceptions import PermissionDenied


class FlashSaleViewSet(viewsets.ModelViewSet):
    serializer_class = FlashSaleSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = FlashSaleFilter
    search_fields = ["restaurant__name","title","discount_percent","min_order_amount"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return FlashSale.objects.none()

        return FlashSale.objects.filter(
            restaurant__user=self.request.user
        ).select_related("restaurant")

    def perform_create(self, serializer):
        restaurant = get_object_or_404(
            Restaurant,
            id=self.request.data.get("restaurant"),
            user=self.request.user
        )
        serializer.save(restaurant=restaurant)

    def list(self, request, *args, **kwargs):
        restaurant_id = request.query_params.get("restaurant")

        queryset = self.filter_queryset(self.get_queryset())

        if restaurant_id:
            restaurant = get_object_or_404(
                Restaurant,
                id=restaurant_id,
                user=request.user
            )
            queryset = queryset.filter(restaurant=restaurant)

        active_sales = [
            sale for sale in queryset
            if sale.is_active()
        ]

        page = self.paginate_queryset(active_sales)

        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(active_sales, many=True)
        return Response(serializer.data)

    def perform_update(self, serializer):
        restaurant = serializer.instance.restaurant

        if restaurant.user != self.request.user:
            raise PermissionDenied("Bu restoranga ruxsatingiz yo'q.")

        serializer.save(restaurant=restaurant)
