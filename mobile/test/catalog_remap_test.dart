import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/services/sync_pusher.dart';

void main() {
  test('uuid совпал — берём серверный id', () {
    expect(SyncPusher.catalogServerIdFor(responseData: {'id': 7, 'uuid': 'a'}, expectedUuid: 'a'), 7);
  });
  test('legacy без uuid — берём id', () {
    expect(SyncPusher.catalogServerIdFor(responseData: {'id': 9}), 9);
  });
  test('uuid не совпал — ошибка, не маппим', () {
    expect(() => SyncPusher.catalogServerIdFor(responseData: {'id': 7, 'uuid': 'b'}, expectedUuid: 'a'), throwsStateError);
  });
  test('нет целого id — ошибка', () {
    expect(() => SyncPusher.catalogServerIdFor(responseData: {'uuid': 'a'}), throwsStateError);
  });
}
