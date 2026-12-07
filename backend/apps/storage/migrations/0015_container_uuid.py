# offline-uuid-1-fix: трёхшаговая миграция.
# Ловушка Django: AddField с callable default вычисляет его ОДИН раз для всех
# существующих строк, поэтому unique=True падал на непустой БД.

import uuid

from django.db import migrations, models


def populate_uuids(apps, schema_editor):
    Container = apps.get_model("storage", "Container")
    batch = []
    for c in Container.objects.filter(uuid__isnull=True).iterator():
        c.uuid = uuid.uuid4()
        batch.append(c)
        if len(batch) >= 500:
            Container.objects.bulk_update(batch, ["uuid"])
            batch = []
    if batch:
        Container.objects.bulk_update(batch, ["uuid"])


class Migration(migrations.Migration):
    dependencies = [
        ("storage", "0014_floorplace_container_floor_level_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="container",
            name="uuid",
            field=models.UUIDField(null=True, editable=False),
        ),
        migrations.RunPython(populate_uuids, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="container",
            name="uuid",
            field=models.UUIDField(
                default=uuid.uuid4,
                editable=False,
                unique=True,
                help_text="UUID тары. Клиент может задать свой при создании; повтор с тем же UUID идемпотентен.",
            ),
        ),
    ]
