import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/services/sync_pusher.dart';

void main() {
  test('binds by uuid regardless of order', () {
    final m = SyncPusher.bulkCreateMapping(
      localIds: [-1, -2],
      created: [{'id': 20, 'uuid': 'b'}, {'id': 10, 'uuid': 'a'}],
      localUuids: {-1: 'a', -2: 'b'},
    );
    expect(m, {-1: 10, -2: 20});
  });
  test('idempotent retry binds same server ids', () {
    final m = SyncPusher.bulkCreateMapping(
      localIds: [-1],
      created: [{'id': 77, 'uuid': 'a'}, {'id': 78, 'uuid': 'z'}],
      localUuids: {-1: 'a'},
    );
    expect(m, {-1: 77});
  });
  test('legacy fallback by index without uuid', () {
    final m = SyncPusher.bulkCreateMapping(
      localIds: [-1, -2],
      created: [{'id': 5}, {'id': 6}],
      localUuids: const {},
    );
    expect(m, {-1: 5, -2: 6});
  });
  test('throws when uuid missing and lengths differ', () {
    expect(
      () => SyncPusher.bulkCreateMapping(
        localIds: [-1, -2],
        created: [{'id': 5, 'uuid': 'other'}],
        localUuids: {-1: 'a', -2: 'b'},
      ),
      throwsStateError,
    );
  });
}
