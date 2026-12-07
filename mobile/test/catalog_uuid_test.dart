import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/db/catalog_dao.dart';
import 'package:wms_geology_mobile/services/catalog_service.dart';
import 'package:wms_geology_mobile/utils/uuid_v4.dart';

void main() {
  test('uuid v4 формат', () {
    final u = newUuidV4();
    expect(u.length, 36);
    expect(u[14], '4');
    expect(['8', '9', 'a', 'b'].contains(u[19]), isTrue);
  });
  test('uuid уникальны', () {
    final s = <String>{};
    for (var i = 0; i < 200; i++) { s.add(newUuidV4()); }
    expect(s.length, 200);
  });
  test('uuid добавляется для справочника', () {
    final p = withCatalogUuid('site', {'code': 'TST'});
    expect(p['uuid'], isA<String>());
    expect(p['code'], 'TST');
  });
  test('переданный uuid сохраняется', () {
    final p = withCatalogUuid('site', {'uuid': 'abc'});
    expect(p['uuid'], 'abc');
  });
  // offline-uuid-4в: топология переведена на uuid — ожидание обновлено.
  test('топология тоже с uuid', () {
    final p = withCatalogUuid('room', {'name': 'Комната'});
    expect(p['uuid'], isA<String>());
    final c = withCatalogUuid('cell', {'code': '1'});
    expect(c['uuid'], isA<String>());
  });
  test('поиск по uuid', () {
    final items = [{'id': -1, 'uuid': 'a'}, {'id': 2, 'uuid': 'b'}];
    expect(findByUuid(items, 'b')!['id'], 2);
    expect(findByUuid(items, 'zz'), isNull);
  });
}
