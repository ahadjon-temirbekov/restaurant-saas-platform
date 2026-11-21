from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from restaurant.models import Job
from restaurant.serializers import JobSerializer
from restaurant.filters import JobFilter
from django_filters import rest_framework as django_filters
from rest_framework import filters

class JobViewSet(viewsets.ModelViewSet):
    queryset = Job.objects.all()
    serializer_class = JobSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = JobFilter
    search_fields = ['restaurant__name',"title","min_salary","max_salary","created_at"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Job.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Job.objects.none()
        
        return Job.objects.filter(restaurant__user=user)



