from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from restaurant.models import Job
from restaurant.serializers import JobSerializer

class JobViewSet(viewsets.ModelViewSet):
    queryset = Job.objects.all()
    serializer_class = JobSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Job.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return Job.objects.none()
        
        return Job.objects.filter(restaurant__user=user)



