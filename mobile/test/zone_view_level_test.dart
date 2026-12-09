import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/utils/zone_view_level.dart';

/// Быстрый конструктор выбора.
ZoneSelection _sel({int? zoneId, int? rowId, int? placeId}) =>
    ZoneSelection(zoneId: zoneId, rowId: rowId, placeId: placeId);

void main() {
  group('defaultZoneLevel', () {
    test('ничего не выбрано — null', () {
      expect(defaultZoneLevel(_sel()), isNull);
    });
    test('выбрана только зона — зона', () {
      expect(defaultZoneLevel(_sel(zoneId: 1)), ZoneViewLevel.zone);
    });
    test('выбран ряд — ряд', () {
      expect(defaultZoneLevel(_sel(zoneId: 1, rowId: 2)), ZoneViewLevel.row);
    });
    test('выбрана стопка — стопка как самый глубокий', () {
      expect(
        defaultZoneLevel(_sel(zoneId: 1, rowId: 2, placeId: 3)),
        ZoneViewLevel.place,
      );
    });
  });

  group('availableZoneLevels', () {
    test('только зона — один уровень', () {
      expect(availableZoneLevels(_sel(zoneId: 1)), [ZoneViewLevel.zone]);
    });
    test('зона и ряд — два уровня от мелкого к глубокому', () {
      expect(availableZoneLevels(_sel(zoneId: 1, rowId: 2)), [
        ZoneViewLevel.zone,
        ZoneViewLevel.row,
      ]);
    });
    test('выбрано всё — три уровня', () {
      expect(availableZoneLevels(_sel(zoneId: 1, rowId: 2, placeId: 3)), [
        ZoneViewLevel.zone,
        ZoneViewLevel.row,
        ZoneViewLevel.place,
      ]);
    });
  });

  group('clampZoneLevel', () {
    test('запрос null — уровень по умолчанию', () {
      expect(
        clampZoneLevel(null, _sel(zoneId: 1, rowId: 2)),
        ZoneViewLevel.row,
      );
    });
    test('запрошена стопка, но выбран только ряд — прижатие к ряду', () {
      expect(
        clampZoneLevel(ZoneViewLevel.place, _sel(zoneId: 1, rowId: 2)),
        ZoneViewLevel.row,
      );
    });
    test('запрошена зона при выбранной стопке — зона, без повышения', () {
      expect(
        clampZoneLevel(
          ZoneViewLevel.zone,
          _sel(zoneId: 1, rowId: 2, placeId: 3),
        ),
        ZoneViewLevel.zone,
      );
    });
    test('ничего не выбрано — null при любом запросе', () {
      expect(clampZoneLevel(ZoneViewLevel.row, _sel()), isNull);
    });
  });

  group('переходы по клику', () {
    test('клик по ряду выбирает ряд и сбрасывает стопку', () {
      final pick = rowPick(7);
      expect(pick.rowId, 7);
      expect(pick.placeId, isNull);
      expect(pick.level, ZoneViewLevel.row);
    });
    test('клик по стопке выбирает стопку и её ряд', () {
      final pick = placePick(9, 7);
      expect(pick.rowId, 7);
      expect(pick.placeId, 9);
      expect(pick.level, ZoneViewLevel.place);
    });
  });
}
