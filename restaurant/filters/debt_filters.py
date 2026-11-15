from django_filters import rest_framework as django_filters
from restaurant.models import Debt

class DebtFilter(django_filters.FilterSet):
    min_amount = django_filters.NumberFilter(field_name='amount', lookup_expr='gte')
    max_amount = django_filters.NumberFilter(field_name='amount', lookup_expr='lte')
    min_paid_amount = django_filters.NumberFilter(field_name='paid_amount', lookup_expr='gte')
    max_paid_amount = django_filters.NumberFilter(field_name='paid_amount', lookup_expr='lte')

    class Meta:
        model = Debt
        fields = [
            "restaurant",
            "min_amount",
            "max_amount",
            "min_paid_amount",
            "max_paid_amount",
            "status",
            "is_notified",
            "due_date",
        ]