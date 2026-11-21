
from django.db.models import Q
from django.db import transaction

from django.shortcuts import get_object_or_404

from rest_framework import viewsets, status, filters, serializers
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.decorators import action

from django_filters import rest_framework as django_filters
from drf_yasg.utils import swagger_auto_schema

from restaurant.models import Debt, Order, Table
from restaurant.serializers import DebtSerializer, PayDebtSerializer
from restaurant.filters import DebtFilter
from restaurant.permissions import IsDebtOwner


class DebtViewSet(viewsets.ModelViewSet):
    queryset = Debt.objects.all()
    serializer_class = DebtSerializer

    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes = [IsAuthenticated, IsDebtOwner]

    filter_backends = (
        django_filters.DjangoFilterBackend,
        filters.SearchFilter,
    )

    filterset_class = DebtFilter

    search_fields = [
        "restaurant__name",
        "full_name",
        "phone",
        "jshshir",
        "amount",
        "paid_amount",
        "description",
    ]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return Debt.objects.none()

        user = self.request.user

        if not user.is_authenticated:
            return Debt.objects.none()

        return Debt.objects.filter(
            Q(restaurant__user=user) |
            Q(
                restaurant__employees__user=user,
                restaurant__employees__status=True,
            )
        ).distinct()

    @transaction.atomic
    def perform_create(self, serializer):
        restaurant = serializer.validated_data["restaurant"]

        if restaurant.user_id != self.request.user.id:
            raise serializers.ValidationError({
                "restaurant": "You cannot create debt for this restaurant."
            })

        order_data = serializer.validated_data["order"]

        order = get_object_or_404(
            Order.objects.select_for_update(),
            pk=order_data.pk,
            restaurant=restaurant,
            complete=False,
        )

        table = get_object_or_404(
            Table.objects.select_for_update(),
            pk=order.table_id,
            restaurant=restaurant,
        )

        debt = serializer.save(
            created_by=self.request.user,
            order=order,
        )

        order.complete = True
        order.save(update_fields=["complete"])

        table.status = False
        table.save(update_fields=["status"])

    @swagger_auto_schema(
        method="post",
        request_body=PayDebtSerializer,
        responses={200: "Debt Paid"},
    )
    @action(
        methods=["post"],
        detail=True,
        url_path="pay-debt",
    )
    def pay_debt(self, request, pk=None):
        debt = self.get_object()

        debt.status = True
        debt.paid_amount = debt.amount
        debt.save(update_fields=["status", "paid_amount"])

        return Response(
            {"message": "Debt Paid"},
            status=status.HTTP_200_OK,
        )
