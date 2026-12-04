import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/models/placement_suggestion.dart";
import "package:wms_geology_mobile/widgets/suggest_placement_dialog.dart";

void main() {
  test("floor patch sets place level and active", () {
    final p = floorPlacePatch(9, 3);
    expect(p["pallet"], isNull);
    expect(p["floor_place"], 9);
    expect(p["floor_level"], 3);
    expect(p["status"], "ACTIVE");
  });
  test("group key joins wo and rt", () {
    const c = SuggestionContainer(id: 1, number: "2", wo: "W1", rt: "ICP");
    expect(containerGroupKey(c), "W1 · ICP");
  });
}
