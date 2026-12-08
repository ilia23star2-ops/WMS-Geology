/// Тексты подтверждения удаления зоны/ряда/стопки.
/// Паритет zones_screen и web zones-crud-tree: одинаковые формулировки
/// во всех точках удаления на планшете.
library;

/// Заголовок диалога подтверждения удаления по виду сущности.
String zoneDeleteTitle(String kind) {
  switch (kind) {
    case 'zone':
      return 'Удалить зону';
    case 'zone-row':
      return 'Удалить ряд';
    default:
      return 'Удалить стопку';
  }
}

/// Текст подтверждения удаления по виду сущности и коду.
String zoneDeleteContent(String kind, String code) {
  switch (kind) {
    case 'zone':
      return 'Удалить зону «$code»? Действие необратимо.';
    case 'zone-row':
      return 'Удалить ряд «$code»? Действие необратимо.';
    default:
      return 'Удалить стопку «$code»? Действие необратимо.';
  }
}
