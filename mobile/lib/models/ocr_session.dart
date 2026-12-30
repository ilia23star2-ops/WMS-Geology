/// Модель сессии оцифровки (6e-1b, 6e-2b).
///
/// Хранит список ячеек с фотографиями в памяти.
/// 6e-2b: зоны разметки per-photo (пиксели оригинала).
/// cell-manual-floor: запись может быть напольной стопкой
/// (floorPlaceId != null, cellId = 0 — заглушка без ячейки).
library;

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import 'ocr_zone.dart';

class CellPhotos {
  final int cellId;

  /// cell-manual-floor: id напольной стопки; null = обычная ячейка.
  final int? floorPlaceId;

  final String fullAddress;
  final List<XFile> photos;

  /// 6e-2b: зоны разметки по пути фото.
  final Map<String, List<OcrZoneMark>> _zonesByPhoto = {};

  /// 6e-a1: уведомляет сессию, чтобы счётчик фото обновился в UI.
  final VoidCallback? onChanged;

  CellPhotos({
    required this.cellId,
    required this.fullAddress,
    this.floorPlaceId,
    List<XFile>? photos,
    this.onChanged,
  }) : photos = photos ?? [];

  /// cell-manual-floor: запись — напольная стопка, а не ячейка.
  bool get isFloor => floorPlaceId != null;

  void addPhoto(XFile photo) {
    photos.add(photo);
    onChanged?.call();
  }

  void removePhoto(int index) {
    if (index >= 0 && index < photos.length) {
      final path = photos[index].path;
      photos.removeAt(index);
      _zonesByPhoto.remove(path);
      onChanged?.call();
    }
  }

  /// 6e-2b: зоны фото (пустой список, если не размечено).
  List<OcrZoneMark> zonesFor(String photoPath) =>
      List.unmodifiable(_zonesByPhoto[photoPath] ?? const []);

  /// 6e-2b: сохранить разметку фото (заменяет предыдущую).
  void setZones(String photoPath, List<OcrZoneMark> zones) {
    _zonesByPhoto[photoPath] = List.of(zones);
    onChanged?.call();
  }

  /// 6e-2b: снять разметку фото.
  void clearZones(String photoPath) {
    _zonesByPhoto.remove(photoPath);
    onChanged?.call();
  }
}

class OcrSession extends ChangeNotifier {
  final List<CellPhotos> _cells = [];

  /// 6e-3-backend-4d: имя пакета; null = автоимя сервера.
  String? _batchName;

  String? get batchName => _batchName;

  void setBatchName(String? value) {
    final trimmed = value?.trim();
    _batchName = (trimmed == null || trimmed.isEmpty) ? null : trimmed;
    notifyListeners();
  }

  List<CellPhotos> get cells => List.unmodifiable(_cells);

  void addCell(int cellId, String fullAddress) {
    // Проверяем, есть ли уже такая ячейка
    if (getCell(cellId) != null) {
      return; // Уже есть
    }

    _cells.add(
      CellPhotos(
        cellId: cellId,
        fullAddress: fullAddress,
        onChanged: notifyListeners,
      ),
    );
    notifyListeners();
  }

  /// cell-manual-floor: добавить напольную стопку (дедуп по id стопки).
  void addFloorPlace(int placeId, String fullAddress) {
    if (getFloorPlace(placeId) != null) {
      return; // Уже есть
    }

    _cells.add(
      CellPhotos(
        cellId: 0,
        floorPlaceId: placeId,
        fullAddress: fullAddress,
        onChanged: notifyListeners,
      ),
    );
    notifyListeners();
  }

  void removeCell(int cellId) {
    _cells.removeWhere((c) => c.cellId == cellId);
    notifyListeners();
  }

  /// cell-manual-floor: убрать конкретную запись (ячейку или стопку).
  /// removeCell(0) снёс бы все стопки сразу — удалять по идентичности.
  void removeEntry(CellPhotos entry) {
    _cells.removeWhere((c) => identical(c, entry));
    notifyListeners();
  }

  CellPhotos? getCell(int cellId) {
    // 6e-a1: без firstOrNull — он из dart:collection, не из material.
    for (final cell in _cells) {
      if (cell.cellId == cellId) return cell;
    }
    return null;
  }

  /// cell-manual-floor: найти запись напольной стопки.
  CellPhotos? getFloorPlace(int placeId) {
    for (final cell in _cells) {
      if (cell.floorPlaceId == placeId) return cell;
    }
    return null;
  }

  void clear() {
    _cells.clear();
    _batchName = null;
    notifyListeners();
  }

  int get totalPhotos =>
      _cells.fold<int>(0, (sum, cell) => sum + cell.photos.length);
}
