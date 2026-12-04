import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/models/catalog.dart';

void main() {
  test('NamedCatalog keeps description', () {
    final n = NamedCatalog.fromJson({'id': 1, 'code': 'B4', 'description': 'У окна'});
    expect(n.description, 'У окна');
    final empty = NamedCatalog.fromJson({'id': 2, 'code': 'B5', 'description': '  '});
    expect(empty.description, isNull);
  });
  test('CellInfo keeps description', () {
    final c = CellInfo.fromJson({'id': 3, 'code': '1', 'description': 'Поддон у стены'});
    expect(c.description, 'Поддон у стены');
  });
}
