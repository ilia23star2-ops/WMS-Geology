import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/models/zone.dart';
import 'package:wms_geology_mobile/widgets/zone_scheme_view.dart';

/// Схема с одним рядом id=7 и переданными местами.
ZoneScheme _scheme(List<ZoneSchemePlace> places) => ZoneScheme(
  id: 1,
  code: "Z1",
  rows: [
    ZoneSchemeRow(id: 7, code: "1", orientation: "horizontal", places: places),
  ],
);

void main() {
  test("nextPlaceCode: null-схема даёт null", () {
    expect(nextPlaceCode(null, 7), isNull);
  });
  test("nextPlaceCode: ряд не найден даёт null", () {
    expect(nextPlaceCode(_scheme(const []), 99), isNull);
  });
  test("nextPlaceCode: пустой ряд даёт 1", () {
    expect(nextPlaceCode(_scheme(const []), 7), "1");
  });
  test("nextPlaceCode: максимум кодов плюс один", () {
    final places = [
      const ZoneSchemePlace(id: 1, code: 1, count: 0, levels: []),
      const ZoneSchemePlace(id: 2, code: 3, count: 0, levels: []),
    ];
    expect(nextPlaceCode(_scheme(places), 7), "4");
  });
}
