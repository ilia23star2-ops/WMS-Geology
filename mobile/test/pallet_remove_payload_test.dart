import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/utils/pallet_remove_payload.dart';

void main() {
  test('payload: обнуляет поддон', () {
    expect(palletRemovePayload()['pallet'], isNull);
  });

  test('payload: возвращает тару в ожидание размещения', () {
    expect(palletRemovePayload()['status'], 'PENDING_PLACEMENT');
  });

  test('подтверждение: подставляет подпись тары', () {
    expect(palletRemoveConfirm('TST1248'), contains('TST1248'));
  });

  test('подтверждение: формулировка веб про поддон', () {
    expect(
      palletRemoveConfirm('TST1'),
      contains('с поддона? Она вернётся в статус «Ожидает размещения».'),
    );
  });
}
