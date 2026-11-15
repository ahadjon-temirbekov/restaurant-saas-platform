from django.db.models.signals import post_delete, pre_save
from django.dispatch import receiver
from restaurant.models import Debt


@receiver(post_delete, sender=Debt)
def delete_debt_photo(sender,instance,**kwargs):
    if instance.photo:
        instance.photo.delete(save=False)


@receiver(pre_save, sender=Debt)
def update_debt_photo(sender, instance, **kwargs):
    if not instance.pk:
        return

    try:
        old_debt = Debt.objects.get(pk=instance.pk)
    except Debt.DoesNotExist:
        return

    if old_debt.photo and old_debt.photo != instance.photo:
        old_debt.photo.delete(save=False)
