from django_filters import rest_framework as django_filters
from restaurant.models import Order

class OrderFilter(django_filters.FilterSet):
    min_price = django_filters.NumberFilter(field_name="final_price",lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="final_price",lookup_expr="lte")
    created = django_filters.DateFilter(field_name="created", lookup_expr="date")
    class Meta:
        model = Order
        fields = [
            'restaurant',
            'table',
            'complete',
            'created',
            'min_price',
            'max_price',
        ]