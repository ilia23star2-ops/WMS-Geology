/// Уровни большой схемы топологии на планшете (mobile-scheme-levels).
///
/// Паритет с веб `utils/schemeLevel.ts`: переключатель Стеллаж|Секция|Ярус.
/// Уровень доступен, если выбран соответствующий узел дерева; запрошенный
/// прижимается к самому глубокому доступному. Ярус без секции даёт срез
/// по всем секциям, секция+ярус — пересечение.
library;

/// Уровень схемы стеллажной топологии (порядок: мелкий → глубокий).
enum RackSchemeLevel { rack, section, tier }

/// Подписи уровней для переключателя (единые с веб).
const Map<RackSchemeLevel, String> kRackSchemeLevelLabels = {
  RackSchemeLevel.rack: 'Стеллаж',
  RackSchemeLevel.section: 'Секция',
  RackSchemeLevel.tier: 'Ярус',
};

/// Что выбрано в дереве топологии.
class RackSelection {
  const RackSelection({this.rackId, this.sectionId, this.tierId});

  final int? rackId;
  final int? sectionId;
  final int? tierId;
}

bool _available(RackSchemeLevel level, RackSelection sel) {
  switch (level) {
    case RackSchemeLevel.tier:
      return sel.tierId != null;
    case RackSchemeLevel.section:
      return sel.sectionId != null;
    case RackSchemeLevel.rack:
      return sel.rackId != null;
  }
}

/// Доступные уровни при текущем выборе, от мелкого к глубокому.
List<RackSchemeLevel> availableRackLevels(RackSelection sel) =>
    RackSchemeLevel.values.where((l) => _available(l, sel)).toList();

/// Уровень по умолчанию — самый глубокий доступный; ничего не выбрано — null.
RackSchemeLevel? defaultRackLevel(RackSelection sel) {
  final avail = availableRackLevels(sel);
  return avail.isEmpty ? null : avail.last;
}

/// Запрошенный уровень, прижатый к самому глубокому доступному.
/// Запрос null — уровень по умолчанию; ничего не выбрано — null.
RackSchemeLevel? clampRackLevel(RackSchemeLevel? requested, RackSelection sel) {
  final fallback = defaultRackLevel(sel);
  if (requested == null) return fallback;
  if (fallback == null) return null;
  return requested.index <= fallback.index ? requested : fallback;
}

/// Ярус для среза и пересечения: минимум полей.
class TierRef {
  const TierRef({required this.id, required this.section, required this.code});

  final int id;
  final int section;
  final String code;
}

/// Одноимённые ярусы всех секций стеллажа (срез по ярусу).
List<int> tierSliceTierIds(
  List<TierRef> tiers,
  List<int> sectionIds,
  String code,
) => tiers
    .where((t) => sectionIds.contains(t.section) && t.code == code)
    .map((t) => t.id)
    .toList();

/// Одноимённый ярус в целевой секции (пересечение секция × ярус).
int? sameTierInSection(List<TierRef> tiers, int sectionId, String code) {
  for (final t in tiers) {
    if (t.section == sectionId && t.code == code) return t.id;
  }
  return null;
}
