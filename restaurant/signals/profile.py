from django.db.models.signals import post_delete, pre_save
from django.dispatch import receiver
from restaurant.models import Profile

@receiver(post_delete, sender=Profile)
def delete_profile_photo(sender, instance, **kwargs):
    if instance.photo:
        instance.photo.delete(save=False)


@receiver(pre_save, sender=Profile)
def update_profile_photo(sender, instance, **kwargs):
    if not instance.pk:
        return

    try:
        old_profile = Profile.objects.get(pk=instance.pk)
    except Profile.DoesNotExist:
        return

    if old_profile.photo and old_profile.photo != instance.photo:
        old_profile.photo.delete(save=False)
