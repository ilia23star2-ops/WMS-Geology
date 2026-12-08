import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/utils/zone_confirm_texts.dart';

void main() {
  test('заголовок удаления зоны', () {
    expect(zoneDeleteTitle('zone'), 'Удалить зону');
  });
  test('заголовок удаления ряда', () {
    expect(zoneDeleteTitle('zone-row'), 'Удалить ряд');
  });
  test('заголовок удаления стопки', () {
    expect(zoneDeleteTitle('floor-place'), 'Удалить стопку');
  });
  test('текст удаления зоны', () {
    expect(
      zoneDeleteContent('zone', 'З1'),
      'Удалить зону «З1»? Действие необратимо.',
    );
  });
  test('текст удаления ряда', () {
    expect(
      zoneDeleteContent('zone-row', 'Р2'),
      'Удалить ряд «Р2»? Действие необратимо.',
    );
  });
  test('текст удаления стопки', () {
    expect(
      zoneDeleteContent('floor-place', '3'),
      'Удалить стопку «3»? Действие необратимо.',
    );
  });
}
