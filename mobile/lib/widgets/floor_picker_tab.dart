/// cell-manual-floor П2б: каскад напольного хранения Зона → Ряд → Стопка.
///
/// Ряды и стопки берутся из схемы зоны (ZoneService.fetchZoneScheme),
/// отдельные запросы рядов/стопок не нужны.
library;

import 'package:flutter/material.dart';

import '../models/zone.dart';
import '../services/zone_service.dart';

/// Выбранная стопка: id места + человекочитаемый адрес.
class FloorSelection {
  const FloorSelection({required this.placeId, required this.address});
  final int placeId;
  final String address;
}

/// Подпись зоны в дропдауне: «Z1 — Имя» или просто код.
String zoneLabel(Zone zone) =>
    zone.name.isNotEmpty ? '${zone.code} — ${zone.name}' : zone.code;

/// Имя комнаты по id; фолбэк, если справочник комнат ещё не загружен.
String roomNameFor(Map<int, String>? roomNames, int roomId) =>
    roomNames?[roomId] ?? 'Комната #$roomId';

/// Адрес стопки в формате backend FloorPlace.__str__:
/// «Комната / Z1 / ряд R1 / место 5».
String floorAddressFor({
  required String roomName,
  required String zoneCode,
  required String rowCode,
  required int placeCode,
}) => '$roomName / $zoneCode / ряд $rowCode / место $placeCode';

T? _findById<T>(List<T>? items, int? id, int Function(T) idOf) {
  if (items == null || id == null) return null;
  for (final item in items) {
    if (idOf(item) == id) return item;
  }
  return null;
}

class FloorPickerTab extends StatefulWidget {
  const FloorPickerTab({
    super.key,
    required this.service,
    required this.roomNames,
    required this.onChanged,
  });

  final ZoneService service;

  /// id комнаты → имя (из уже загруженного справочника комнат пикера).
  final Map<int, String>? roomNames;

  /// null = выбор сброшен/неполный.
  final ValueChanged<FloorSelection?> onChanged;

  @override
  State<FloorPickerTab> createState() => _FloorPickerTabState();
}

class _FloorPickerTabState extends State<FloorPickerTab> {
  List<Zone>? _zones;
  Zone? _selectedZone;
  ZoneScheme? _scheme;
  ZoneSchemeRow? _selectedRow;
  ZoneSchemePlace? _selectedPlace;
  bool _isLoading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadZones();
  }

  Future<void> _loadZones() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final zones = await widget.service.fetchZones();
      if (!mounted) return;
      setState(() {
        _zones = zones;
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _error = 'Не удалось загрузить зоны: $e';
      });
    }
  }

  Future<void> _loadScheme(int zoneId) async {
    setState(() {
      _isLoading = true;
      _error = null;
      _scheme = null;
      _selectedRow = null;
      _selectedPlace = null;
    });
    widget.onChanged(null);
    try {
      final scheme = await widget.service.fetchZoneScheme(zoneId);
      if (!mounted) return;
      setState(() {
        _scheme = scheme;
        _isLoading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _isLoading = false;
        _error = 'Не удалось загрузить схему зоны: $e';
      });
    }
  }

  void _emitSelection() {
    final zone = _selectedZone;
    final row = _selectedRow;
    final place = _selectedPlace;
    if (zone == null || row == null || place == null) {
      widget.onChanged(null);
      return;
    }
    widget.onChanged(
      FloorSelection(
        placeId: place.id,
        address: floorAddressFor(
          roomName: roomNameFor(widget.roomNames, zone.room),
          zoneCode: zone.code,
          rowCode: row.code,
          placeCode: place.code,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final rows = _scheme?.rows ?? const <ZoneSchemeRow>[];
    final places = _selectedRow?.places ?? const <ZoneSchemePlace>[];
    final String zoneHint;
    if (_zones == null) {
      zoneHint = 'Загрузка…';
    } else if (_zones!.isEmpty) {
      zoneHint = 'Нет зон';
    } else {
      zoneHint = 'Выберите зону';
    }
    final String rowHint;
    if (_selectedZone == null) {
      rowHint = 'Сначала зона';
    } else if (_scheme == null) {
      rowHint = 'Загрузка…';
    } else if (rows.isEmpty) {
      rowHint = 'Нет рядов';
    } else {
      rowHint = 'Выберите ряд';
    }
    final String placeHint;
    if (_selectedRow == null) {
      placeHint = 'Сначала ряд';
    } else if (places.isEmpty) {
      placeHint = 'Нет мест';
    } else {
      placeHint = 'Выберите стопку';
    }

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _dd<int>(
          label: 'Зона',
          value: _selectedZone?.id,
          enabled: !_isLoading && (_zones?.isNotEmpty ?? false),
          hint: zoneHint,
          items: [
            for (final z in _zones ?? const <Zone>[])
              DropdownMenuItem(value: z.id, child: Text(zoneLabel(z))),
          ],
          onChanged: (id) {
            final zone = _findById<Zone>(_zones, id, (z) => z.id);
            setState(() => _selectedZone = zone);
            if (zone != null) _loadScheme(zone.id);
          },
        ),
        const SizedBox(height: 12),
        _dd<int>(
          label: 'Ряд',
          value: _selectedRow?.id,
          enabled: !_isLoading && _selectedZone != null && rows.isNotEmpty,
          hint: rowHint,
          items: [
            for (final r in rows)
              DropdownMenuItem(value: r.id, child: Text('Ряд ${r.code}')),
          ],
          onChanged: (id) {
            setState(() {
              _selectedRow = _findById<ZoneSchemeRow>(rows, id, (r) => r.id);
              _selectedPlace = null;
            });
            _emitSelection();
          },
        ),
        const SizedBox(height: 12),
        _dd<int>(
          label: 'Стопка',
          value: _selectedPlace?.id,
          enabled: !_isLoading && _selectedRow != null && places.isNotEmpty,
          hint: placeHint,
          items: [
            for (final p in places)
              DropdownMenuItem(
                value: p.id,
                child: Text(
                  p.count > 0
                      ? 'Место ${p.code} · тар: ${p.count}'
                      : 'Место ${p.code}',
                ),
              ),
          ],
          onChanged: (id) {
            setState(
              () => _selectedPlace = _findById<ZoneSchemePlace>(
                places,
                id,
                (p) => p.id,
              ),
            );
            _emitSelection();
          },
        ),
        if (_isLoading) ...[
          const SizedBox(height: 12),
          const LinearProgressIndicator(),
        ],
        if (_error != null) ...[
          const SizedBox(height: 12),
          Text(
            _error!,
            style: TextStyle(color: Theme.of(context).colorScheme.error),
          ),
          TextButton(
            onPressed: _isLoading
                ? null
                : () {
                    final zone = _selectedZone;
                    if (zone == null) {
                      _loadZones();
                    } else {
                      _loadScheme(zone.id);
                    }
                  },
            child: const Text('Повторить'),
          ),
        ],
      ],
    );
  }

  Widget _dd<T>({
    required String label,
    required T? value,
    required bool enabled,
    required String hint,
    required List<DropdownMenuItem<T>> items,
    required ValueChanged<T?> onChanged,
  }) {
    final bool ready = enabled && items.isNotEmpty;
    return DropdownButtonFormField<T>(
      key: ValueKey<String>('$label:${value ?? -1}'),
      initialValue: value,
      isExpanded: true,
      decoration: InputDecoration(
        labelText: label,
        border: const OutlineInputBorder(),
      ),
      hint: Text(hint),
      disabledHint: Text(hint),
      items: ready ? items : const [],
      onChanged: ready ? onChanged : null,
    );
  }
}
