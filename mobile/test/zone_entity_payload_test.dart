import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/services/zone_service.dart";

void main() {
  test("zone payload keeps room and name", () {
    final p = zoneEntityPayload(kind: "zone", code: "Z1", name: "У окна", description: "опис", parentId: 5);
    expect(p["code"], "Z1");
    expect(p["room"], 5);
    expect(p["name"], "У окна");
  });
  test("row orientation normalized", () {
    final v = zoneEntityPayload(kind: "zone-row", code: "2", orientation: "vertical", parentId: 7);
    expect(v["orientation"], "vertical");
    expect(v["zone"], 7);
    final h = zoneEntityPayload(kind: "zone-row", code: "2", orientation: "xxx", parentId: 7);
    expect(h["orientation"], "horizontal");
  });
  test("place code is number", () {
    final p = zoneEntityPayload(kind: "floor-place", code: "3", parentId: 9);
    expect(p["code"], 3);
    expect(p["row"], 9);
  });
  test("update payload has no parent", () {
    final p = zoneEntityPayload(kind: "zone", code: "Z2", name: "n");
    expect(p.containsKey("room"), isFalse);
  });
}
