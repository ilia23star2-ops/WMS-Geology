/// Отбор тар для добавления в партию печати (паритет web AddContainersDialog).
library;

/// Поиск как в вебе: по номеру тары или по id (trim + lowerCase).
/// Пустой запрос пропускает всё.
bool addContainerSearchMatch(String query, {String? number, required int id}) {
  final q = query.trim().toLowerCase();
  if (q.isEmpty) return true;
  if ((number ?? "").toLowerCase().contains(q)) return true;
  return id.toString().contains(q);
}

/// Исключает тары, уже добавленные в партию (паритет excludedContainerIds).
List<T> excludeAdded<T>(
  List<T> items,
  Set<int> excluded,
  int Function(T) idOf,
) {
  return items.where((e) => !excluded.contains(idOf(e))).toList();
}

/// Число страниц серверной пагинации (в вебе pageSize 50).
int addContainersPageCount(int count, int pageSize) {
  if (count <= 0 || pageSize <= 0) return 1;
  return (count + pageSize - 1) ~/ pageSize;
}
