import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/models/placement_suggestion.dart";

void main() {
  test("parses cells and floors", () {
    final p = PlacementSuggestions.fromJson({
      "suggestions": [{"cell_id": 1, "full_address": "B4/1/1/A/1", "reason": "Совпадения: ТИ", "score": 5, "capacity_used": 1, "capacity_max": 3, "containers": [{"id": 7, "number": "2", "wo": "W", "rt": "ICP"}]}],
      "floor_suggestions": [{"place_id": 9, "address": "B4/Z1/1/1", "free_level": 3, "count": 2, "score": 20, "reason": "Совпадения: Участок, ТИ", "containers": []}],
    });
    expect(p.cells.single.cellId, 1);
    expect(p.cells.single.containers.single.number, "2");
    expect(p.floors.single.freeLevel, 3);
    expect(p.floorsFirst, isTrue);
  });
  test("floorsFirst false when cells win", () {
    final p = PlacementSuggestions.fromJson({"suggestions": [{"cell_id": 1, "score": 25, "containers": []}], "floor_suggestions": [{"place_id": 2, "score": 20, "free_level": 1, "containers": []}]});
    expect(p.floorsFirst, isFalse);
  });
  test("visible caps top tier at three", () {
    CellSuggestion c(int id, int score) => CellSuggestion(cellId: id, fullAddress: "a", reason: "r", score: score, capacityUsed: 0, capacityMax: 3, containers: const []);
    final v = visibleCellSuggestions([c(1, 20), c(2, 20), c(3, 20), c(4, 20), c(5, 5)]);
    expect(v.length, 3);
    expect(v.map((s) => s.cellId).toList(), [1, 2, 3]);
  });
  test("visible fills from rest", () {
    CellSuggestion c(int id, int score) => CellSuggestion(cellId: id, fullAddress: "a", reason: "r", score: score, capacityUsed: 0, capacityMax: 3, containers: const []);
    final v = visibleCellSuggestions([c(1, 20), c(2, 5), c(3, 5), c(4, 5), c(5, 1)]);
    expect(v.map((s) => s.cellId).toList(), [1, 2, 3]);
    final all = visibleCellSuggestions([c(1, 20), c(2, 5)], showAll: true);
    expect(all.length, 2);
  });
}
