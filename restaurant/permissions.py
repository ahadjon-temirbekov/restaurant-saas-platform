from django.shortcuts import get_object_or_404
from rest_framework import permissions
from restaurant.models import Restaurant

class IsRestaurantOwnerOrEmployee(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.user_id == request.user.id

        is_employee = obj.employees.filter(
            user=request.user,
            status=True
        ).exists()

        if request.method in permissions.SAFE_METHODS:
            return is_owner or is_employee

        return is_owner

class IsTableOwnerOrEmployee(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user == request.user
        is_employee = obj.restaurant.employees.filter(
            user=request.user,
            status=True
        ).exists()

        if request.method in permissions.SAFE_METHODS:
            return is_owner or is_employee

        return is_owner

class IsOrderOwnerOrEmployee(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user == request.user
        is_employee = obj.restaurant.employees.filter(
            user=request.user,
            status=True
        ).exists()

        if request.method in permissions.SAFE_METHODS:
            return is_owner or is_employee

        return is_owner

class IsOrderItemOwnerOrEmployee(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.order.restaurant.user == request.user
        is_employee = obj.order.restaurant.employees.filter(
            user=request.user,
            status=True
        ).exists()

        if request.method in permissions.SAFE_METHODS:
            return is_owner or is_employee

        return is_owner


class IsAddToOrderView(permissions.BasePermission):
    def has_permission(self, request, view):
        restaurant_id = (
                request.data.get("restaurant")
                or request.query_params.get("restaurant")
        )

        if not restaurant_id:
            return False

        restaurant = Restaurant.objects.filter(id=restaurant_id).first()

        if not restaurant:
            return False
        is_owner = restaurant.user == request.user
        is_employee = restaurant.employees.filter(
            user=request.user,
            status=True
        ).exists()
        return is_owner or is_employee


class IsEmployeeOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user == request.user
        is_self = obj.user == request.user

        if is_owner:
            return True

        if is_self and request.method in permissions.SAFE_METHODS:
            return True

        return False


class IsFlashSaleOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user == request.user
        is_employee = obj.restaurant.employees.filter(
            user=request.user,
            status=True
        ).exists()
        if request.method in permissions.SAFE_METHODS:
            return is_owner or is_employee
        return is_owner


class IsDebtOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user == request.user
        is_employee = obj.restaurant.employees.filter(
            user=request.user,
            status=True
        ).exists()
        if request.method in permissions.SAFE_METHODS:
            return is_owner or is_employee
        return is_owner


class IsJobOfferOwner(permissions.BasePermission):

    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user_id == request.user.id
        is_recipient = obj.user_id == request.user.id

        action = getattr(view, "action", None)

        if action in ["accept_offer", "reject_offer"]:
            return is_recipient

        if action == "cancel":
            return is_owner

        if action in ["update", "partial_update", "destroy"]:
            return is_owner

        return is_owner or is_recipient


class IsCategoryOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user == request.user

        if is_owner:
            return True

        if request.method in permissions.SAFE_METHODS:
            return obj.restaurant.employees.filter(
                user=request.user,
                status=True
            ).exists()

        return False


class IsProductOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user == request.user

        if is_owner:
            return True

        if request.method in permissions.SAFE_METHODS:
            return obj.restaurant.employees.filter(
                user=request.user,
                status=True
            ).exists()

        return False

class IsKitchenTicketOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user == request.user

        if is_owner:
            return True

        if request.method in permissions.SAFE_METHODS:
            return obj.restaurant.employees.filter(
                user=request.user,
                status=True
            ).exists()

        return False


class IsKitchenTicketItemOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        is_owner = obj.restaurant.user == request.user

        is_active_employee = obj.restaurant.employees.filter(
            user=request.user,
            status=True
        ).exists()

        if is_owner:
            return True

        if is_active_employee:
            return (
                request.method in permissions.SAFE_METHODS
                or request.method == "PATCH"
            )

        return False







