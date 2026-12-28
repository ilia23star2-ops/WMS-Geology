"""Переименование справочника Лаборатории -> Организации (orgs-rework П1a)."""

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ("samples", "0012_sample_fill_op_id"),
        ("users", "0004_userprofile_laboratory"),
        ("picking", "0002_shipment_assembled_at_shipment_cancel_reason_and_more"),
        ("picking", "0005_shipment_origin_laboratory"),
        ("receiving", "0001_initial"),
        ("storage", "0004_alter_containertype_options_containertype_laboratory_and_more"),
    ]

    operations = [
        migrations.RenameModel(
            old_name="Laboratory",
            new_name="Organization",
        ),
    ]
