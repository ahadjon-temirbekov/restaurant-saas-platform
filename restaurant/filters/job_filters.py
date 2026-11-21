from django_filters import rest_framework as django_filters
from restaurant.models import Job

class JobFilter(django_filters.FilterSet):
    class Meta:
        model = Job
        fields = [
            "restaurant",
            "min_salary",
            "max_salary",
        ]