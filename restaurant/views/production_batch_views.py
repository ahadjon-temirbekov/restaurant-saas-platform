from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from restaurant.filters import ProductionBatchFilter
from restaurant.models import ProductionBatch
from restaurant.serializers import ProductionBatchSerializer
from django_filters import rest_framework as django_filters
from rest_framework import  filters

class ProductionBatchViewSet(viewsets.ModelViewSet):
    queryset = ProductionBatch.objects.all()
    serializer_class = ProductionBatchSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = ProductionBatchFilter
    search_fields = ["restaurant__name","product__name","quantity_produced","notes"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ProductionBatch.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return ProductionBatch.objects.none()

        return ProductionBatch.objects.filter(restaurant__user=user)


    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)