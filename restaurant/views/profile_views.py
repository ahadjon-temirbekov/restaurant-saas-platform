from rest_framework import viewsets, mixins
from rest_framework.permissions import IsAuthenticated

from restaurant.models import Profile
from restaurant.serializers import ProfileSerializer


class ProfileViewSet(
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet
):
    serializer_class = ProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Profile.objects.none()

        return Profile.objects.filter(user=self.request.user)
