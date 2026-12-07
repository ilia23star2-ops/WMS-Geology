import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/widgets/sync_pending_badge.dart';

void main() {
  test('онлайн: количество', () {
    expect(syncResultMessage(done: 'Создано тар', count: 3), 'Создано тар: 3');
  });
  test('офлайн: та же база + каноническая фраза', () {
    expect(syncResultMessage(done: 'Создано тар', count: 3, queued: true), 'Создано тар: 3 · Ожидает синхронизации');
  });
  test('название субъекта', () {
    expect(syncResultMessage(done: 'Создано', subject: 'Ящик'), 'Создано: Ящик');
  });
  test('название видно и офлайн', () {
    expect(syncResultMessage(done: 'Создано', subject: 'Ящик', queued: true), 'Создано: Ящик · Ожидает синхронизации');
  });
  test('без субъекта и количества', () {
    expect(syncResultMessage(done: 'Сохранено'), 'Сохранено');
  });
  test('пустой субъект не даёт двоеточия', () {
    expect(syncResultMessage(done: 'Создано', subject: ''), 'Создано');
  });
  // offline-uuid-3б-2: канонические формулировки размещения и сохранения.
  test('размещение офлайн', () {
    expect(syncResultMessage(done: 'Тара размещена', queued: true), 'Тара размещена · Ожидает синхронизации');
  });
  test('сохранение проб офлайн', () {
    expect(syncResultMessage(done: 'Сохранено', queued: true), 'Сохранено · Ожидает синхронизации');
  });
  // offline-uuid-3б-2: карточка тары — те же формулировки.
  test('шапка тары офлайн', () {
    expect(syncResultMessage(done: 'Тара сохранена', queued: true), 'Тара сохранена · Ожидает синхронизации');
  });
  test('массовый статус проб офлайн', () {
    expect(syncResultMessage(done: 'Пробы обновлены', count: 4, queued: true), 'Пробы обновлены: 4 · Ожидает синхронизации');
  });
  // offline-uuid-3б-3: операции над пробой — единые формулировки.
  test('утилизация офлайн', () {
    expect(syncResultMessage(done: 'Проба утилизирована', queued: true), 'Проба утилизирована · Ожидает синхронизации');
  });
  test('возврат из утилизации офлайн', () {
    expect(syncResultMessage(done: 'Проба возвращена', queued: true), 'Проба возвращена · Ожидает синхронизации');
  });
  test('удаление пробы офлайн', () {
    expect(syncResultMessage(done: 'Проба удалена', queued: true), 'Проба удалена · Ожидает синхронизации');
  });
}
