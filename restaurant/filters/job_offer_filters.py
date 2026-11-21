from django_filters import rest_framework as django_filters
from restaurant.models import JobOffer

class JobOfferFilter(django_filters.FilterSet):
    class Meta:
        model = JobOffer
        fields = [
            "restaurant",
            "job",
            "status",
        ]