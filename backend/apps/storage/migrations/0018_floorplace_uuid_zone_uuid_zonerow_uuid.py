# offline-uuid-4д: трёхшаговая миграция — AddField(null) → свой uuid каждой строке → unique.
import uuid

from django.db import migrations, models


def populate_uuids(apps, schema_editor):
    names = ["FloorPlace", "Zone", "ZoneRow"]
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
        ('storage', '0017_cell_uuid_rack_uuid_room_uuid_section_uuid_tier_uuid'),
    ]

    operations = [
        migrations.AddField(model_name="floorplace", name="uuid", field=models.UUIDField(null=True, editable=False)),
        migrations.AddField(model_name="zone", name="uuid", field=models.UUIDField(null=True, editable=False)),
        migrations.AddField(model_name="zonerow", name="uuid", field=models.UUIDField(null=True, editable=False)),
        migrations.RunPython(populate_uuids, migrations.RunPython.noop),
        migrations.AlterField(model_name="floorplace", name="uuid", field=models.UUIDField(default=uuid.uuid4, editable=False, help_text='UUID записи. Клиент может задать свой при создании; повтор идемпотентен.', unique=True)),
        migrations.AlterField(model_name="zone", name="uuid", field=models.UUIDField(default=uuid.uuid4, editable=False, help_text='UUID записи. Клиент может задать свой при создании; повтор идемпотентен.', unique=True)),
        migrations.AlterField(model_name="zonerow", name="uuid", field=models.UUIDField(default=uuid.uuid4, editable=False, help_text='UUID записи. Клиент может задать свой при создании; повтор идемпотентен.', unique=True)),
    ]
