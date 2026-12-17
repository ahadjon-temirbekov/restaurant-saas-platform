from django.urls import path,include
from rest_framework import routers
from restaurant import views
from restaurant.services.ai_test import AIChatView

router = routers.DefaultRouter()
router.register('restaurants',views.RestaurantViewSet)
router.register('tables',views.TableViewSet)
router.register('categories',views.CategoryViewSet)
router.register('products',views.ProductViewSet)
router.register('order',views.OrderViewSet)
router.register('debt',views.DebtViewSet)
router.register('order-item',views.OrderItemViewSet)
router.register('employee',views.EmployeeViewSet)
router.register('job',views.JobViewSet)
router.register('job-offers',views.JobOfferViewSet)
router.register('work-schedule',views.WorkScheduleViewSet)
router.register('flash-sale', views.FlashSaleViewSet, basename='flash-sale')
router.register('ingredients', views.IngredientViewSet)
router.register('recipe-items', views.RecipeItemViewSet)
router.register('production-batches', views.ProductionBatchViewSet)
router.register('profile', views.ProfileViewSet,basename='profile')
router.register('kitchen-tickets', views.KitchenTicketViewSet,basename='kitchen-tickets')
router.register('kitchen-ticket-items', views.KitchenTicketItemViewSet,basename='kitchen-ticket-items')

urlpatterns = [
    path('',include(router.urls)),
    path('add-to-order/',views.AddToOrderView.as_view(),name='add-to-order'),
    path('remove-to-order/',views.RemoveToOrderView.as_view(),name='remove-to-order'),
    path('order-items/',views.OrderItems.as_view(),name='order-items'),
    path('order-confirm/',views.OrderConfirm.as_view(),name='order-confirm'),
    path('order-check/',views.OrderCheck.as_view(),name='order-check'),
    path('statistics/',views.Statistics.as_view(),name='statistics'),
    path('available-users/',views.AvailableUsersView.as_view(),name='available-users'),

    path("ai/chat/", AIChatView.as_view(), name="ai-chat"),
]
