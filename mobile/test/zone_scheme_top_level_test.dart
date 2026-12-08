import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/models/zone.dart';
import 'package:wms_geology_mobile/widgets/zone_scheme_view.dart';

/// Ряд с местами, у которых заданные списки уровней.
ZoneSchemeRow _row(List<List<int>> levelsPerPlace) => ZoneSchemeRow(
  id: 7,
  code: "1",
  orientation: "horizontal",
  places: [
    for (var i = 0; i < levelsPerPlace.length; i++)
      ZoneSchemePlace(
        id: i + 1,
        code: i + 1,
        count: levelsPerPlace[i].length,
        levels: [
          for (final lv in levelsPerPlace[i])
            ZoneSchemeLevel(containerId: i + 1, level: lv),
        ],
      ),
  ],
);

void main() {
  test("schemeTopLevel: пустой ряд даёт 1", () {
    expect(schemeTopLevel(_row(const [])), 1);
  });
  test("schemeTopLevel: один занятый ярус даёт 2", () {
    expect(
      schemeTopLevel(
        _row(const [
          [1],
        ]),
      ),
      2,
    );
  });
  test("schemeTopLevel: максимум ярусов плюс один", () {
    expect(
      schemeTopLevel(
        _row(const [
          [1],
          [1, 2, 3],
        ]),
      ),
      4,
    );
  });
}
