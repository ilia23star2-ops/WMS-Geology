import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/services/zone_service.dart";

void main() {
  test("path per kind", () {
    expect(zoneEntityPath("zone"), "/storage/zones/");
    expect(zoneEntityPath("zone-row"), "/storage/zone-rows/");
    expect(zoneEntityPath("floor-place"), "/storage/floor-places/");
  });
  test("update payload omits parent", () {
    final p = zoneEntityPayload(kind: "zone", code: "5", name: "Зона", description: "о");
    expect(p.containsKey("room"), isFalse);
    expect(p["code"], "5");
    expect(p["name"], "Зона");
  });
  test("create payload includes parent and numeric place code", () {
    final p = zoneEntityPayload(kind: "floor-place", code: "7", parentId: 3);
    expect(p["row"], 3);
    expect(p["code"], 7);
  });
}
