from restaurant.models import ProductionBatch
from django_filters import rest_framework as django_filters

class ProductionBatchFilter(django_filters.FilterSet):
    min_quantity_produced = django_filters.NumberFilter(field_name="quantity_produced",lookup_expr="gte")
    max_quantity_produced = django_filters.NumberFilter(field_name="quantity_produced",lookup_expr="lte")
    class Meta:
        model = ProductionBatch
        fields = [
            "restaurant",
            "min_quantity_produced",
            "max_quantity_produced",
        ]