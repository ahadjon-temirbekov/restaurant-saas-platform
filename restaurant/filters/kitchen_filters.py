from django_filters import rest_framework as django_filters
from restaurant.models import KitchenTicket,KitchenTicketItem

class KitchenTicketFilter(django_filters.FilterSet):
    created_at = django_filters.DateFilter(field_name="created_at", lookup_expr="date")

    class Meta:
        model = KitchenTicket
        fields = [
            "restaurant",
            "order",
            "created_at"
        ]

class KitchenTicketItemFilter(django_filters.FilterSet):
    created_at = django_filters.DateFilter(field_name="created_at",lookup_expr="date")
    ready_at = django_filters.DateFilter(field_name="ready_at",lookup_expr="date")
    min_quantity = django_filters.NumberFilter(field_name="quantity",lookup_expr="gte")
    max_quantity = django_filters.NumberFilter(field_name="quantity",lookup_expr="lte")
    class Meta:
        model = KitchenTicketItem
        fields = [
            "restaurant",
            "product",
            "min_quantity",
            "max_quantity",
            "status",
            "created_at",
            "ready_at",
        ]