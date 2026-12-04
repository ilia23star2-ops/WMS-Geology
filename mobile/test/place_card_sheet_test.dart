import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/widgets/place_card_sheet.dart";

void main() {
  test("remove payload clears place and sets pending", () {
    final p = placeRemovePayload();
    expect(p["floor_place"], isNull);
    expect(p["floor_level"], isNull);
    expect(p["status"], "PENDING_PLACEMENT");
  });
  test("container label falls back to id", () {
    expect(placeContainerLabel("2", 289), "2");
    expect(placeContainerLabel(null, 289), "#289");
    expect(placeContainerLabel("", 289), "#289");
  });
}
