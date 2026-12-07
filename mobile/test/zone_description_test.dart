import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/models/zone.dart";

void main() {
  test("zone description parsed", () {
    final z = Zone.fromJson({"id": 1, "room": 2, "code": "5", "name": "Зона", "description": "описание"});
    expect(z.description, "описание");
  });
  test("scheme row description default empty", () {
    final r = ZoneSchemeRow.fromJson({"id": 1, "code": "1", "orientation": "horizontal", "places": []});
    expect(r.description, "");
  });
}
