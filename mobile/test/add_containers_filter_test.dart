import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/utils/add_containers_filter.dart';

void main() {
  test('поиск: пустой запрос пропускает всё', () {
    expect(addContainerSearchMatch('', number: 'TST1', id: 7), isTrue);
  });

  test('поиск: запрос из пробелов пропускает всё', () {
    expect(addContainerSearchMatch('   ', number: 'TST1', id: 7), isTrue);
  });

  test('поиск: совпадение по номеру без учёта регистра', () {
    expect(addContainerSearchMatch('tst12', number: 'TST1248', id: 7), isTrue);
  });

  test('поиск: совпадение по id', () {
    expect(addContainerSearchMatch('124', number: null, id: 1248), isTrue);
  });

  test('поиск: нет совпадения ни по номеру, ни по id', () {
    expect(addContainerSearchMatch('zzz', number: 'TST1', id: 7), isFalse);
  });

  test('исключение: уже добавленные тары убираются', () {
    final left = excludeAdded<int>([1, 2, 3], {2}, (e) => e);
    expect(left, [1, 3]);
  });

  test('исключение: пустой набор добавленных оставляет всё', () {
    final left = excludeAdded<int>([1, 2], <int>{}, (e) => e);
    expect(left, [1, 2]);
  });

  test('пагинация: 120 записей по 50 дают 3 страницы', () {
    expect(addContainersPageCount(120, 50), 3);
  });

  test('пагинация: пустой список даёт одну страницу', () {
    expect(addContainersPageCount(0, 50), 1);
  });
}
