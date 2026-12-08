import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/utils/container_search.dart';

void main() {
  test('поиск: пустой запрос пропускает всё', () {
    expect(containerSearchMatch('', number: 'TST1'), isTrue);
  });

  test('поиск: запрос из пробелов пропускает всё', () {
    expect(containerSearchMatch('   ', number: 'TST1'), isTrue);
  });

  test('поиск: совпадение по номеру без учёта регистра', () {
    expect(containerSearchMatch('tst', number: 'TST1248'), isTrue);
  });

  test('поиск: совпадение по Н/З', () {
    expect(containerSearchMatch('трав', workOrder: '02-ТРАВ0243'), isTrue);
  });

  test('поиск: совпадение по ТИ', () {
    expect(containerSearchMatch('геох', research: 'Геохимия'), isTrue);
  });

  test('поиск: нет совпадения ни по одному полю', () {
    expect(
      containerSearchMatch(
        'zzz',
        number: 'TST1',
        workOrder: '02-ТРАВ0243',
        research: 'Геохимия',
      ),
      isFalse,
    );
  });

  test('группа: пустые Н/З и ТИ дают заглушки', () {
    expect(containerGroupKey(), 'Без Н/З | Без ТИ');
  });

  test('группа: заполненные Н/З и ТИ идут в ключ', () {
    expect(
      containerGroupKey(workOrder: '02-ТРАВ0243', research: 'Геохимия'),
      '02-ТРАВ0243 | Геохимия',
    );
  });
}
