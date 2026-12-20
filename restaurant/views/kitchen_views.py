from django.db.models import Q
from rest_framework import viewsets
from restaurant.models import KitchenTicket,KitchenTicketItem
from restaurant.serializers import KitchenTicketSerializer,KitchenTicketItemSerializer
from rest_framework.permissions import IsAuthenticated
from restaurant.permissions import IsKitchenTicketOwner,IsKitchenTicketItemOwner
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from django_filters import rest_framework as django_filters
from rest_framework import filters
from restaurant.filters import KitchenTicketFilter,KitchenTicketItemFilter

class KitchenTicketViewSet(viewsets.ModelViewSet):
    queryset = KitchenTicket.objects.none()
    serializer_class = KitchenTicketSerializer

    permission_classes = [IsAuthenticated, IsKitchenTicketOwner]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = KitchenTicketFilter
    search_fields = [
        "restaurant__name",
    ]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return KitchenTicket.objects.none()

        user = self.request.user

        if not user.is_authenticated:
            return KitchenTicket.objects.none()

        return KitchenTicket.objects.filter(
            Q(restaurant__user=user) |
            Q(
                restaurant__employees__user=user,
                restaurant__employees__status=True,
            )
        ).distinct()

    def perform_create(self, serializer):
        user = self.request.user
        restaurant = serializer.validated_data.get('restaurant')

        if restaurant is None:
            raise ValidationError({"restaurant": "Restoran ko'rsatilishi shart."})

        is_owner = restaurant.user_id == user.id
        is_active_employee = restaurant.employees.filter(
            user=user,
            status=True
        ).exists()

        if not (is_owner or is_active_employee):
            raise PermissionDenied(
                "Sizda ushbu restoranga ma'lumot qo'shish huquqi yo'q."
            )

        serializer.save(created_by=user)

    def update(self, request, *args, **kwargs):
        obj = self.get_object()

        if not obj.is_active:
            raise PermissionDenied("Yopilgan ticketga o'zgartirish kiritish mumkin emas.")

        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        obj = self.get_object()

        if not obj.is_active:
            raise PermissionDenied("Yopilgan ticketga o'zgartirish kiritish mumkin emas.")

        return super().destroy(request, *args, **kwargs)

class KitchenTicketItemViewSet(viewsets.ModelViewSet):
    queryset = KitchenTicketItem.objects.none()
    serializer_class = KitchenTicketItemSerializer

    permission_classes = [IsAuthenticated, IsKitchenTicketItemOwner]
    filter_backends = (django_filters.DjangoFilterBackend,filters.SearchFilter)
    filterset_class = KitchenTicketItemFilter
    search_fields = [
        "restaurant__name",
        "product__name",
        "quantity",
        "status",
    ]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return KitchenTicketItem.objects.none()

        user = self.request.user

        if not user.is_authenticated:
            return KitchenTicketItem.objects.none()

        return KitchenTicketItem.objects.filter(
            Q(restaurant__user=user) |
            Q(
                restaurant__employees__user=user,
                restaurant__employees__status=True,
            )
        ).distinct()

    def perform_create(self, serializer):
        user = self.request.user
        restaurant = serializer.validated_data.get("restaurant")

        if restaurant is None:
            raise ValidationError({"restaurant": "Restoran ko'rsatilishi shart."})

        is_owner = restaurant.user_id == user.id
        is_active_employee = restaurant.employees.filter(
            user=user,
            status=True
        ).exists()

        if not (is_owner or is_active_employee):
            raise PermissionDenied(
                "Sizda ushbu restoranga ma'lumot qo'shish huquqi yo'q."
            )

        serializer.save()

    def update(self, request, *args, **kwargs):
        obj = self.get_object()
        user = request.user

        is_owner = obj.restaurant.user_id == user.id
        is_active_employee = obj.restaurant.employees.filter(
            user=user,
            status=True
        ).exists()

        if not (is_owner or is_active_employee):
            raise PermissionDenied("Sizda bu amalni bajarish huquqi yo'q.")

        if not obj.ticket.is_active:
            raise PermissionDenied("Yopilgan ticketga o'zgartirish kiritish mumkin emas.")


        if "status" in request.data:
            if set(request.data.keys()) != {"status"}:
                raise ValidationError(
                    "Status o'zgartirilganda boshqa maydonlarni yubormang."
                )

            obj.set_status(
                new_status=request.data["status"],
                user=user
            )

            serializer = self.get_serializer(obj)
            return Response(serializer.data)

        if is_active_employee and not is_owner:
            raise PermissionDenied(
                "Oshxona xodimi faqat statusni o'zgartira oladi."
            )

        return super().update(request, *args, **kwargs)



