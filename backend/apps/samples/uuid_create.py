"""offline-uuid-4: идемпотентное создание по клиентскому UUID."""


class UuidIdempotentCreateMixin:
    """Повтор запроса с тем же uuid возвращает существующую запись.

    uuid не передан — поле убирается, чтобы сработал дефолт модели.
    """

    def create(self, validated_data):
        client_uuid = validated_data.get("uuid")
        if client_uuid is None:
            validated_data.pop("uuid", None)
        else:
            model = self.Meta.model
            existing = model.objects.filter(uuid=client_uuid).first()
            if existing is not None:
                return existing
        return super().create(validated_data)
