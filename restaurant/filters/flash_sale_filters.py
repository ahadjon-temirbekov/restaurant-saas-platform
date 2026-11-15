from restaurant.models import FlashSale
from django_filters import rest_framework as django_filters

class FlashSaleFilter(django_filters.FilterSet):
    min_discount_percent = django_filters.NumberFilter(field_name="discount_percent",lookup_expr="gte")
    max_discount_percent = django_filters.NumberFilter(field_name="discount_percent",lookup_expr="lte")
    class Meta:
        model = FlashSale
        fields = [
            "restaurant",
            "min_discount_percent",
            "max_discount_percent",
            "active",
            "start_time",
            "end_time",
        ]