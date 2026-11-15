from django.db.models.signals import post_delete, pre_save
from django.dispatch import receiver
from restaurant.models import Product


@receiver(post_delete, sender=Product)
def delete_product_image(sender,instance,**kwargs):
    if instance.image:
        instance.image.delete(save=False)

@receiver(pre_save, sender=Product)
def update_product_image(sender, instance, **kwargs):
    if not instance.pk:
        return
    try:
        old_product = Product.objects.get(pk=instance.pk)
    except Product.DoesNotExist:
        return

    if old_product.image and old_product.image != instance.image:
        old_product.image.delete(save=False)
