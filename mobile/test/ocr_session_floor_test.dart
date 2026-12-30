/// cell-manual-floor П2а: напольные записи в сессии оцифровки.
library;

import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker/image_picker.dart';
import 'package:wms_geology_mobile/models/ocr_session.dart';

void main() {
  group('OcrSession: напольное хранение', () {
    test('addFloorPlace создаёт запись без ячейки', () {
      final session = OcrSession();
      session.addFloorPlace(7, 'Кернохранилище / Z1 / ряд R1 / место 5');
      final entry = session.getFloorPlace(7)!;
      expect(entry.isFloor, true);
      expect(entry.cellId, 0);
      expect(entry.fullAddress, 'Кернохранилище / Z1 / ряд R1 / место 5');
    });

    test('повторный addFloorPlace не дублирует запись', () {
      final session = OcrSession();
      session.addFloorPlace(7, 'A');
      session.addFloorPlace(7, 'A');
      expect(session.cells.length, 1);
    });

    test('removeEntry убирает только свою стопку', () {
      final session = OcrSession();
      session.addFloorPlace(7, 'A');
      session.addFloorPlace(8, 'B');
      session.removeEntry(session.getFloorPlace(7)!);
      expect(session.cells.length, 1);
      expect(session.getFloorPlace(8), isNotNull);
    });

    test('removeCell не трогает напольную запись', () {
      final session = OcrSession();
      session.addCell(3, 'Склад / 1 / A / A / 1');
      session.addFloorPlace(7, 'A');
      session.removeCell(3);
      expect(session.cells.length, 1);
      expect(session.getFloorPlace(7), isNotNull);
    });

    test('totalPhotos считает фото напольной записи', () {
      final session = OcrSession();
      session.addFloorPlace(7, 'A');
      session.getFloorPlace(7)!.addPhoto(XFile('floor.jpg'));
      expect(session.totalPhotos, 1);
    });

    test('addFloorPlace и removeEntry уведомляют слушателей', () {
      final session = OcrSession();
      var notifications = 0;
      session.addListener(() => notifications++);
      session.addFloorPlace(7, 'A');
      session.removeEntry(session.getFloorPlace(7)!);
      expect(notifications, 2);
    });
  });
}
