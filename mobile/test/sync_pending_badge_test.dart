import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/widgets/place_card_sheet.dart';
import 'package:wms_geology_mobile/widgets/sync_pending_badge.dart';

void main() {
  test('единая подпись отметки', () {
    expect(kSyncPendingLabel, 'Ожидает синхронизации');
  });
  test('временный id не показываем', () {
    expect(placeContainerLabel(null, -1764000), 'Заготовка');
    expect(placeContainerLabel('', -1), 'Заготовка');
  });
  test('серверный id — паритет с веб', () {
    expect(placeContainerLabel(null, 5), '#5');
  });
  test('номер важнее id', () {
    expect(placeContainerLabel('T-1', -1), 'T-1');
  });
  // offline-uuid-3: пустой номер при серверном id — паритет с веб.
  test('пустой номер и серверный id', () {
    expect(placeContainerLabel('', 5), '#5');
  });
  test('номер из пробела не считается номером', () {
    expect(placeContainerLabel('T-9', -3), 'T-9');
  });
}
