from django.db.models.signals import post_save
from django.dispatch import receiver
from restaurant.models import Order,KitchenTicket

@receiver(post_save, sender=Order)
def create_order_kitchen(sender, instance, created, **kwargs):
    if created:
        KitchenTicket.objects.create(
            restaurant=instance.restaurant,
            order=instance,
            created_by=instance.created_by
        )