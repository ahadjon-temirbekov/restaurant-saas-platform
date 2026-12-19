from django.db.models.signals import post_save
from django.dispatch import receiver
from restaurant.models import Order,KitchenTicket,OrderItem,KitchenTicketItem

@receiver(post_save, sender=Order)
def create_order_kitchen_ticket(sender, instance, created, **kwargs):
    if created:
        KitchenTicket.objects.create(
            restaurant=instance.restaurant,
            order=instance,
            created_by=instance.created_by
        )

@receiver(post_save, sender=OrderItem)
def create_order_item_kitchen_ticket_item(sender, instance, created, **kwargs):
    if created:
        KitchenTicketItem.objects.create(
            restaurant=instance.order.restaurant,
            ticket=instance.order.kitchen_tickets.get(),
            order_item=instance,
            product=instance.product,
            quantity=instance.quantity
        )