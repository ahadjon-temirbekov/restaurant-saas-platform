
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('restaurant', '0023_rename_recipe_item_recipeitem_and_more'),
    ]

    operations = [
        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.RenameModel(
                    old_name='recipe_item',
                    new_name='RecipeItem',
                ),
            ],
        ),
    ]
