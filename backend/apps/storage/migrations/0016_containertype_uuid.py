# offline-uuid-4: трёхшаговая миграция — AddField(null) → свой uuid каждой строке → unique.
import uuid

from django.db import migrations, models


def populate_uuids(apps, schema_editor):
    names = ["ContainerType"]
    for name in names:
        Model = apps.get_model("storage", name)
        batch = []
        for obj in Model.objects.filter(uuid__isnull=True).iterator():
            obj.uuid = uuid.uuid4()
            batch.append(obj)
            if len(batch) >= 500:
                Model.objects.bulk_update(batch, ["uuid"])
                batch = []
        if batch:
            Model.objects.bulk_update(batch, ["uuid"])


class Migration(migrations.Migration):
    dependencies = [
        ('storage', '0015_container_uuid'),
    ]

    operations = [
        migrations.AddField(model_name="containertype", name="uuid", field=models.UUIDField(null=True, editable=False)),
        migrations.RunPython(populate_uuids, migrations.RunPython.noop),
        migrations.AlterField(model_name="containertype", name="uuid", field=models.UUIDField(default=uuid.uuid4, editable=False, help_text='UUID записи. Клиент может задать свой при создании; повтор идемпотентен.', unique=True)),
    ]
