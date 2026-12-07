"""offline-uuid-4: идемпотентное создание по клиентскому UUID."""

from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.fields import empty


class UuidIdempotentCreateMixin:
    """Повтор запроса с тем же uuid возвращает существующую запись.

    Проверка идёт ДО валидаторов уникальности (UniqueValidator,
    UniqueTogetherValidator): иначе идентичный повтор отклонялся бы
    как дубль, хотя это тот же самый запрос.
    """

    _idempotent_instance = None

    def run_validation(self, data=empty):
        client_uuid = data.get("uuid") if isinstance(data, dict) else None
        if client_uuid:
            try:
                existing = self.Meta.model.objects.filter(uuid=client_uuid).first()
            except (ValueError, DjangoValidationError):
                existing = None  # невалидный uuid — пусть решает валидация
            if existing is not None:
                self._idempotent_instance = existing
                return {}
        return super().run_validation(data)

    def create(self, validated_data):
        if self._idempotent_instance is not None:
            return self._idempotent_instance
        client_uuid = validated_data.get("uuid")
        if client_uuid is None:
            validated_data.pop("uuid", None)
        else:
            found = self.Meta.model.objects.filter(uuid=client_uuid).first()
            if found is not None:
                return found
        return super().create(validated_data)
