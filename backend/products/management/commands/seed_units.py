from django.core.management.base import BaseCommand
from products.models import Unit


class Command(BaseCommand):
    help = 'Seed database with common units of measurement'

    def handle(self, *args, **kwargs):
        units = [
            {'name': 'Piece', 'abbreviation': 'pcs'},
            {'name': 'Kilogram', 'abbreviation': 'kg'},
            {'name': 'Gram', 'abbreviation': 'g'},
            {'name': 'Liter', 'abbreviation': 'L'},
            {'name': 'Milliliter', 'abbreviation': 'mL'},
            {'name': 'Box', 'abbreviation': 'box'},
            {'name': 'Pack', 'abbreviation': 'pack'},
            {'name': 'Dozen', 'abbreviation': 'doz'},
            {'name': 'Meter', 'abbreviation': 'm'},
            {'name': 'Centimeter', 'abbreviation': 'cm'},
        ]

        created_count = 0
        for unit_data in units:
            unit, created = Unit.objects.get_or_create(
                name=unit_data['name'],
                defaults={'abbreviation': unit_data['abbreviation']}
            )
            if created:
                created_count += 1
                self.stdout.write(
                    self.style.SUCCESS(f'Created unit: {unit.name}')
                )

        self.stdout.write(
            self.style.SUCCESS(f'\nSeeded {created_count} units successfully!')
        )
