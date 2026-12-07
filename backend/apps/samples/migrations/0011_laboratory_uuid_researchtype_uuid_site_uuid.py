# offline-uuid-4: трёхшаговая миграция — AddField(null) → свой uuid каждой строке → unique.
import uuid

from django.db import migrations, models


def populate_uuids(apps, schema_editor):
    names = ["Laboratory", "ResearchType", "Site"]
    for name in names:
        Model = apps.get_model("samples", name)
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
        ('samples', '0010_alter_sample_options_alter_sampleworkorder_options_and_more'),
    ]

    operations = [
        migrations.AddField(model_name="laboratory", name="uuid", field=models.UUIDField(null=True, editable=False)),
        migrations.AddField(model_name="researchtype", name="uuid", field=models.UUIDField(null=True, editable=False)),
        migrations.AddField(model_name="site", name="uuid", field=models.UUIDField(null=True, editable=False)),
        migrations.RunPython(populate_uuids, migrations.RunPython.noop),
        migrations.AlterField(model_name="laboratory", name="uuid", field=models.UUIDField(default=uuid.uuid4, editable=False, help_text='UUID записи. Клиент может задать свой при создании; повтор идемпотентен.', unique=True)),
        migrations.AlterField(model_name="researchtype", name="uuid", field=models.UUIDField(default=uuid.uuid4, editable=False, help_text='UUID записи. Клиент может задать свой при создании; повтор идемпотентен.', unique=True)),
        migrations.AlterField(model_name="site", name="uuid", field=models.UUIDField(default=uuid.uuid4, editable=False, help_text='UUID записи. Клиент может задать свой при создании; повтор идемпотентен.', unique=True)),
    ]
