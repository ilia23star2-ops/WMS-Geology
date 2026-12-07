import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/db/container_dao.dart';
import 'package:wms_geology_mobile/services/container_service.dart';

void main() {
  test('uuid v4 format', () {
    final u = newContainerUuid();
    expect(u.length, 36);
    expect(u[8], '-');
    expect(u[13], '-');
    expect(u[14], '4');
    expect(u[18], '-');
    expect(u[23], '-');
    expect(['8', '9', 'a', 'b'].contains(u[19]), isTrue);
  });
  test('uuid unique across 200', () {
    final s = <String>{};
    for (var i = 0; i < 200; i++) { s.add(newContainerUuid()); }
    expect(s.length, 200);
  });
  test('rows carry uuid', () {
    final rows = containerRowsForSave([{'id': -1, 'uuid': 'abc', 'updated_at': 'x'}]);
    expect(rows.single['uuid'], 'abc');
  });
  test('rows uuid null when absent', () {
    final rows = containerRowsForSave([{'id': 5}]);
    expect(rows.single['uuid'], isNull);
  });
}
