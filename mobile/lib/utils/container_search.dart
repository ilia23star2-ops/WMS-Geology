/// Поиск и группировка тары в карточке ячейки (паритет web CellContentsDialog).
library;

/// Совпадение тары с запросом: номер, Н/З, ТИ (trim + lowerCase).
/// Пустой запрос возвращает все записи — как в вебе.
bool containerSearchMatch(
  String query, {
  String? number,
  String? workOrder,
  String? research,
}) {
  final q = query.trim().toLowerCase();
  if (q.isEmpty) return true;
  final fields = <String>[number ?? '', workOrder ?? '', research ?? ''];
  for (final f in fields) {
    if (f.toLowerCase().contains(q)) return true;
  }
  return false;
}

/// Ключ группы тары «Н/З | ТИ» с заглушками как в вебе.
String containerGroupKey({String? workOrder, String? research}) {
  final wo = (workOrder == null || workOrder.isEmpty) ? 'Без Н/З' : workOrder;
  final rt = (research == null || research.isEmpty) ? 'Без ТИ' : research;
  return [wo, rt].join(' | ');
}
