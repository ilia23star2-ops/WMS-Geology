/// Снятие тары с поддона (паритет web CellContentsDialog).
library;

/// Payload снятия тары с поддона: обнуляет поддон и возвращает в ожидание.
Map<String, dynamic> palletRemovePayload() => <String, dynamic>{
  "pallet": null,
  "status": "PENDING_PLACEMENT",
};

/// Текст подтверждения снятия с поддона (формулировка веб).
String palletRemoveConfirm(String label) =>
    "Убрать тару $label с поддона? Она вернётся в статус «Ожидает размещения».";
