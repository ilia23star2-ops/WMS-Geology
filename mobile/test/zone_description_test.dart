import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/models/zone.dart';

void main() {
  test('zone models keep description', () {
    final z = Zone.fromJson({'id': 1, 'room': 1, 'code': 'Z1', 'description': 'У окна'});
    expect(z.description, 'У окна');
    final r = ZoneRow.fromJson({'id': 2, 'zone': 1, 'code': '1', 'description': 'Вдоль стены'});
    expect(r.description, 'Вдоль стены');
    final p = ZoneSchemePlace.fromJson({'id': 3, 'code': 1, 'count': 0, 'levels': [], 'description': 'Посередине'});
    expect(p.description, 'Посередине');
    final empty = Zone.fromJson({'id': 4, 'room': 1, 'code': 'Z2', 'description': '  '});
    expect(empty.description, isNull);
  });
}
