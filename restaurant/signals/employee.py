from django.db.models.signals import  post_delete, pre_save
from django.dispatch import receiver
from restaurant.models import Employee


@receiver(post_delete, sender=Employee)
def delete_employee_photo(sender,instance,**kwargs):
    if instance.photo:
        instance.photo.delete(save=False)

@receiver(pre_save, sender=Employee)
def update_employee_photo(sender, instance, **kwargs):
    if not instance.pk:
        return

    try:
        old_employee = Employee.objects.get(pk=instance.pk)
    except Employee.DoesNotExist:
        return

    if old_employee.photo and old_employee.photo != instance.photo:
        old_employee.photo.delete(save=False)
