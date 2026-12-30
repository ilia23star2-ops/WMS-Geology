/// cell-manual-floor П2б: хелперы напольного пикера + PickedLocation.
library;

import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/models/catalog.dart';
import 'package:wms_geology_mobile/models/zone.dart';
import 'package:wms_geology_mobile/widgets/cell_picker_dialog.dart';
import 'package:wms_geology_mobile/widgets/floor_picker_tab.dart';

void main() {
  group('zoneLabel', () {
    test('код + имя', () {
      const zone = Zone(id: 1, room: 9, code: 'Z1', name: 'Зона 1');
      expect(zoneLabel(zone), 'Z1 — Зона 1');
    });

    test('без имени — только код', () {
      const zone = Zone(id: 1, room: 9, code: 'Z1', name: '');
      expect(zoneLabel(zone), 'Z1');
    });
  });

  group('roomNameFor', () {
    test('имя из справочника', () {
      expect(roomNameFor({9: 'Кернохранилище'}, 9), 'Кернохранилище');
    });

    test('фолбэк, если комнаты нет в справочнике', () {
      expect(roomNameFor(null, 9), 'Комната #9');
      expect(roomNameFor({1: 'Склад'}, 9), 'Комната #9');
    });
  });

  test('floorAddressFor — формат backend FloorPlace.__str__', () {
    expect(
      floorAddressFor(
        roomName: 'Кернохранилище',
        zoneCode: 'Z1',
        rowCode: 'R1',
        placeCode: 5,
      ),
      'Кернохранилище / Z1 / ряд R1 / место 5',
    );
  });

  group('PickedLocation', () {
    test('cell — не напольный', () {
      const picked = PickedLocation.cell(CellInfo(id: 3, label: '1'));
      expect(picked.isFloor, false);
      expect(picked.cell!.id, 3);
      expect(picked.floorPlaceId, isNull);
    });

    test('floor — напольный, с адресом', () {
      const picked = PickedLocation.floor(placeId: 7, address: 'A / Z1');
      expect(picked.isFloor, true);
      expect(picked.floorPlaceId, 7);
      expect(picked.floorAddress, 'A / Z1');
      expect(picked.cell, isNull);
    });
  });
}
