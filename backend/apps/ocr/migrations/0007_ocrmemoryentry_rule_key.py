"""rule-key: ключ правила памяти включает resolved_value (И-10).

Конфликтующие пары «буква→цифра» живут отдельными строками, а не
перезаписывают друг друга: одна ошибочная правка больше не может
отравить накопленное правило.
"""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('ocr', '0006_alter_ocrmemoryentry_zone_type'),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name='ocrmemoryentry',
            name='uniq_ocr_memory_zone_raw',
        ),
        migrations.AddConstraint(
            model_name='ocrmemoryentry',
            constraint=models.UniqueConstraint(
                fields=['zone_type', 'raw_token', 'resolved_value'],
                name='uniq_ocr_memory_zone_raw_value',
            ),
        ),
    ]