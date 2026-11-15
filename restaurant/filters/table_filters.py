from django_filters import rest_framework as django_filters # python -m pip install django-filters
from restaurant.models import Table

class TableFilter(django_filters.FilterSet):
    class Meta:
        model = Table
        fields = [
            "restaurant",
            "status",
        ]