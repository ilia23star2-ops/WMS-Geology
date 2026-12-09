/// Уровни схемы напольной зоны на планшете (mobile-scheme-levels).
///
/// Паритет с веб `utils/zoneViewLevel.ts`: переключатель Зона|Ряд|Стопка.
/// Уровень доступен, если выбран соответствующий узел; запрошенный
/// прижимается к самому глубокому доступному.
///
/// Не путать со `schemeTopLevel`: там числовой ярус стопки.
library;

/// Уровень просмотра схемы зоны (порядок: мелкий → глубокий).
enum ZoneViewLevel { zone, row, place }

/// Подписи уровней для переключателя (единые с веб).
const Map<ZoneViewLevel, String> kZoneViewLevelLabels = {
  ZoneViewLevel.zone: 'Зона',
  ZoneViewLevel.row: 'Ряд',
  ZoneViewLevel.place: 'Стопка',
};

/// Что выбрано в дереве зоны.
class ZoneSelection {
  const ZoneSelection({this.zoneId, this.rowId, this.placeId});

  final int? zoneId;
  final int? rowId;
  final int? placeId;
}

bool _available(ZoneViewLevel level, ZoneSelection sel) {
  switch (level) {
    case ZoneViewLevel.place:
      return sel.placeId != null;
    case ZoneViewLevel.row:
      return sel.rowId != null;
    case ZoneViewLevel.zone:
      return sel.zoneId != null;
  }
}

/// Доступные уровни при текущем выборе, от мелкого к глубокому.
List<ZoneViewLevel> availableZoneLevels(ZoneSelection sel) =>
    ZoneViewLevel.values.where((l) => _available(l, sel)).toList();

/// Уровень по умолчанию — самый глубокий доступный; ничего не выбрано — null.
ZoneViewLevel? defaultZoneLevel(ZoneSelection sel) {
  final avail = availableZoneLevels(sel);
  return avail.isEmpty ? null : avail.last;
}

/// Запрошенный уровень, прижатый к самому глубокому доступному.
ZoneViewLevel? clampZoneLevel(ZoneViewLevel? requested, ZoneSelection sel) {
  final fallback = defaultZoneLevel(sel);
  if (requested == null) return fallback;
  if (fallback == null) return null;
  return requested.index <= fallback.index ? requested : fallback;
}

/// Результат перехода по клику на схеме.
class ZonePick {
  const ZonePick({
    required this.rowId,
    required this.placeId,
    required this.level,
  });

  final int? rowId;
  final int? placeId;
  final ZoneViewLevel level;
}

/// Клик по названию ряда: выбрать ряд, стопку сбросить.
ZonePick rowPick(int rowId) =>
    ZonePick(rowId: rowId, placeId: null, level: ZoneViewLevel.row);

/// Клик по подписи стопки: выбрать стопку и её ряд.
ZonePick placePick(int placeId, int rowId) =>
    ZonePick(rowId: rowId, placeId: placeId, level: ZoneViewLevel.place);
