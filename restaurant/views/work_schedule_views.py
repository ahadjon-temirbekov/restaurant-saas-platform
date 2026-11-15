
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from restaurant.models import WorkSchedule
from restaurant.serializers import WorkScheduleSerializer


class WorkScheduleViewSet(viewsets.ModelViewSet):
    queryset = WorkSchedule.objects.all()
    serializer_class = WorkScheduleSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return WorkSchedule.objects.none()

        user = self.request.user
        if not user.is_authenticated:
            return WorkSchedule.objects.none()

        qs = WorkSchedule.objects.filter(restaurant__user=user)

        if self.action == "list":
            restaurant_id = (
                self.request.query_params.get("restaurant_id")
                or self.request.query_params.get("restaurant")
            )
            if restaurant_id:
                qs = qs.filter(restaurant_id=restaurant_id)

        return qs.order_by("-date", "start_time")
