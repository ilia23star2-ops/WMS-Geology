"""Разовый ремонт стопок: уровни 1..N без дырок (floor-stack-gravity)."""
from django.core.management.base import BaseCommand

from apps.storage.models import FloorPlace
from apps.storage.services.floor_gravity import collapse_floor_stack


class Command(BaseCommand):
    help = "Уплотнить все стопки напольного хранения: уровни 1..N без дырок."

    def handle(self, *args, **options):
        total = 0
        for place in FloorPlace.objects.all():
            total += collapse_floor_stack(place.id)
        self.stdout.write(self.style.SUCCESS(f"Опущено тар: {total}"))
