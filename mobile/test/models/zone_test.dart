import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/models/zone.dart";

void main() {
  test("zoneListPayload: массив и results", () {
    expect(zoneListPayload([{"id": 1}]).length, 1);
    expect(zoneListPayload({"results": [{"id": 2}]}).length, 1);
  });
  test("ZoneScheme.fromJson: ряды/места/стопки", () {
    final s = ZoneScheme.fromJson({
      "id": 7, "code": "Z1",
      "rows": [
        {"id": 11, "code": "R1", "orientation": "horizontal",
         "places": [
           {"id": 21, "code": 1, "count": 2,
            "levels": [
              {"container_id": 31, "level": 1, "number": "4", "nz": "TST1", "research": "AAA"},
              {"container_id": 32, "level": 2, "number": null, "nz": null, "research": null},
            ]},
         ]},
      ],
    });
    expect(s.rows.length, 1);
    expect(s.rows.first.places.first.count, 2);
    expect(s.rows.first.places.first.levels.first.nz, "TST1");
    expect(s.rows.first.places.first.levels[1].number, isNull);
  });
}
