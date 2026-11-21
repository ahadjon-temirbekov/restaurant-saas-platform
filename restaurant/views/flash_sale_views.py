from django.db.models import Q
from django.shortcuts import get_object_or_404

from rest_framework import viewsets, filters
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from django_filters import rest_framework as django_filters

from restaurant.models import FlashSale, Restaurant
from restaurant.serializers import FlashSaleSerializer
from restaurant.filters import FlashSaleFilter
from restaurant.permissions import IsFlashSaleOwner


class FlashSaleViewSet(viewsets.ModelViewSet):
    serializer_class = FlashSaleSerializer
    permission_classes = [IsAuthenticated, IsFlashSaleOwner]

    filter_backends = (
        django_filters.DjangoFilterBackend,
        filters.SearchFilter,
    )

    filterset_class = FlashSaleFilter
    search_fields = [
        "restaurant__name",
        "title",
    ]

    def get_accessible_restaurants(self):
        return Restaurant.objects.filter(
            Q(user=self.request.user) |
            Q(
                employees__user=self.request.user,
                employees__status=True
            )
        ).distinct()

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return FlashSale.objects.none()

        return FlashSale.objects.filter(
            Q(restaurant__user=self.request.user) |
            Q(
                restaurant__employees__user=self.request.user,
                restaurant__employees__status=True
            )
        ).select_related(
            "restaurant"
        ).distinct()

    def perform_create(self, serializer):
        restaurant = get_object_or_404(
            Restaurant,
            id=self.request.data.get("restaurant"),
            user=self.request.user
        )

        serializer.save(restaurant=restaurant)

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())

        restaurant_id = request.query_params.get("restaurant")

        if restaurant_id:
            restaurant = get_object_or_404(
                self.get_accessible_restaurants(),
                id=restaurant_id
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