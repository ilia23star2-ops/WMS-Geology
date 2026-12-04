/// Модели рекомендаций размещения (mobile-sorting-helper).
/// Паритет web SuggestPlacementDialog: suggestions + floor_suggestions.
library;

class SuggestionContainer {
  const SuggestionContainer({required this.id, required this.number, this.wo = "", this.rt = ""});
  final int id;
  final String number;
  final String wo;
  final String rt;
  factory SuggestionContainer.fromJson(Map<String, dynamic> j) => SuggestionContainer(
    id: (j["id"] as num).toInt(),
    number: (j["number"] ?? "") as String,
    wo: (j["wo"] ?? "") as String,
    rt: (j["rt"] ?? "") as String,
  );
}

class CellSuggestion {
  const CellSuggestion({required this.cellId, required this.fullAddress, required this.reason, required this.score, required this.capacityUsed, required this.capacityMax, required this.containers});
  final int cellId;
  final String fullAddress;
  final String reason;
  final int score;
  final int capacityUsed;
  final int capacityMax;
  final List<SuggestionContainer> containers;
  factory CellSuggestion.fromJson(Map<String, dynamic> j) => CellSuggestion(
    cellId: (j["cell_id"] as num).toInt(),
    fullAddress: (j["full_address"] ?? "") as String,
    reason: (j["reason"] ?? "") as String,
    score: (j["score"] as num?)?.toInt() ?? 0,
    capacityUsed: (j["capacity_used"] as num?)?.toInt() ?? 0,
    capacityMax: (j["capacity_max"] as num?)?.toInt() ?? 0,
    containers: ((j["containers"] ?? []) as List).map((e) => SuggestionContainer.fromJson(e as Map<String, dynamic>)).toList(),
  );
}

class FloorSuggestion {
  const FloorSuggestion({required this.placeId, required this.address, required this.freeLevel, required this.count, required this.score, required this.reason, required this.containers});
  final int placeId;
  final String address;
  final int freeLevel;
  final int count;
  final int score;
  final String reason;
  final List<SuggestionContainer> containers;
  factory FloorSuggestion.fromJson(Map<String, dynamic> j) => FloorSuggestion(
    placeId: (j["place_id"] as num).toInt(),
    address: (j["address"] ?? "") as String,
    freeLevel: (j["free_level"] as num?)?.toInt() ?? 1,
    count: (j["count"] as num?)?.toInt() ?? 0,
    score: (j["score"] as num?)?.toInt() ?? 0,
    reason: (j["reason"] ?? "") as String,
    containers: ((j["containers"] ?? []) as List).map((e) => SuggestionContainer.fromJson(e as Map<String, dynamic>)).toList(),
  );
}

class PlacementSuggestions {
  const PlacementSuggestions({required this.cells, required this.floors});
  final List<CellSuggestion> cells;
  final List<FloorSuggestion> floors;

  /// Блок стопок выше ячеек, если лучший score стопок выше (паритет web).
  bool get floorsFirst => (floors.isNotEmpty ? floors.first.score : -1) > (cells.isNotEmpty ? cells.first.score : -1);

  factory PlacementSuggestions.fromJson(Map<String, dynamic> j) => PlacementSuggestions(
    cells: ((j["suggestions"] ?? []) as List).map((e) => CellSuggestion.fromJson(e as Map<String, dynamic>)).toList(),
    floors: ((j["floor_suggestions"] ?? []) as List).map((e) => FloorSuggestion.fromJson(e as Map<String, dynamic>)).toList(),
  );
}

/// Видимые варианты: топ-уровень скоринга, до 3 (паритет web).
List<CellSuggestion> visibleCellSuggestions(List<CellSuggestion> cells, {bool showAll = false}) {
  if (showAll || cells.isEmpty) return cells;
  final top = cells.first.score;
  final topTier = cells.where((s) => s.score == top).toList();
  if (topTier.length >= 3) return topTier.take(3).toList();
  final rest = cells.where((s) => s.score != top).toList();
  return [...topTier, ...rest.take(3 - topTier.length)];
}
