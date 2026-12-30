/// Диалог ручного выбора места хранения (mobile-cell-manual).
///
/// Стеллаж: 5 каскадных dropdown Комната → Стеллаж → Секция → Ярус → Ячейка.
/// Напольное (cell-manual-floor): Зона → Ряд → Стопка из схемы зоны.
/// Возвращает `PickedLocation` (ячейка ИЛИ стопка) или `null` при отмене.
library;

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/catalog.dart';
import '../providers/auth_provider.dart';
import '../services/catalog_service.dart';
import '../services/zone_service.dart';
import 'floor_picker_tab.dart';

/// Результат пикера: ячейка ИЛИ напольная стопка (cell-manual-floor).
class PickedLocation {
  const PickedLocation.cell(CellInfo this.cell)
    : floorPlaceId = null,
      floorAddress = null;

  const PickedLocation.floor({required int placeId, required String address})
    : cell = null,
      floorPlaceId = placeId,
      floorAddress = address;

  final CellInfo? cell;
  final int? floorPlaceId;
  final String? floorAddress;

  bool get isFloor => floorPlaceId != null;
}

/// Открыть диалог выбора места и вернуть [PickedLocation] или `null`.
Future<PickedLocation?> showCellPickerDialog(BuildContext context) {
  return showDialog<PickedLocation>(
    context: context,
    builder: (_) => const _CellPickerDialog(),
  );
}

class _CellPickerDialog extends StatefulWidget {
  const _CellPickerDialog();

  @override
  State<_CellPickerDialog> createState() => _CellPickerDialogState();
}

class _CellPickerDialogState extends State<_CellPickerDialog> {
  // Списки (null = ещё не загружено, [] = пусто).
  List<NamedCatalog>? _rooms;
  List<NamedCatalog>? _racks;
  List<NamedCatalog>? _sections;
  List<NamedCatalog>? _tiers;
  List<CellInfo>? _cells;

  // Выбранные id (null = ещё не выбрано).
  int? _selectedRoom;
  int? _selectedRack;
  int? _selectedSection;
  int? _selectedTier;
  CellInfo? _selectedCell;

  String? _error;
  bool _isLoading = false;

  // cell-manual-floor: режим «Напольное» и выбор стопки.
  bool _isFloorMode = false;
  FloorSelection? _floorSelection;
  late final ZoneService _zoneService;

  @override
  void initState() {
    super.initState();
    _zoneService = ZoneService(
      api: context.read<AuthProvider>().service.apiClient,
    );
    _loadRooms();
  }

  CatalogService get _service => context.read<CatalogService>();

  void _setError(String msg) {
    if (mounted) setState(() => _error = msg);
  }

  Future<void> _loadRooms() async {
    setState(() {
      _isLoading = true;
      _error = null;
    });
    try {
      final rooms = await _service.fetchRooms();
      if (!mounted) return;
      setState(() {
        _rooms = rooms;
        _isLoading = false;
      });
    } catch (e) {
      _setError('Не удалось загрузить комнаты: $e');
    }
  }

  Future<void> _loadRacks(int roomId) async {
    setState(() {
      _isLoading = true;
      _error = null;
      _racks = null;
      _sections = null;
      _tiers = null;
      _cells = null;
      _selectedRack = null;
      _selectedSection = null;
      _selectedTier = null;
      _selectedCell = null;
    });
    try {
      final racks = await _service.fetchRacks(roomId);
      if (!mounted) return;
      setState(() {
        _racks = racks;
        _isLoading = false;
      });
    } catch (e) {
      _setError('Не удалось загрузить стеллажи: $e');
    }
  }

  Future<void> _loadSections(int rackId) async {
    setState(() {
      _isLoading = true;
      _error = null;
      _sections = null;
      _tiers = null;
      _cells = null;
      _selectedSection = null;
      _selectedTier = null;
      _selectedCell = null;
    });
    try {
      final sections = await _service.fetchSections(rackId);
      if (!mounted) return;
      setState(() {
        _sections = sections;
        _isLoading = false;
      });
    } catch (e) {
      _setError('Не удалось загрузить секции: $e');
    }
  }

  Future<void> _loadTiers(int sectionId) async {
    setState(() {
      _isLoading = true;
      _error = null;
      _tiers = null;
      _cells = null;
      _selectedTier = null;
      _selectedCell = null;
    });
    try {
      final tiers = await _service.fetchTiers(sectionId);
      if (!mounted) return;
      setState(() {
        _tiers = tiers;
        _isLoading = false;
      });
    } catch (e) {
      _setError('Не удалось загрузить ярусы: $e');
    }
  }

  Future<void> _loadCells(int tierId) async {
    setState(() {
      _isLoading = true;
      _error = null;
      _cells = null;
      _selectedCell = null;
    });
    try {
      final cells = await _service.fetchCellsDetailed(tierId);
      if (!mounted) return;
      setState(() {
        _cells = cells;
        _isLoading = false;
      });
    } catch (e) {
      _setError('Не удалось загрузить ячейки: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    final bool canConfirm = _isFloorMode
        ? _floorSelection != null
        : _selectedCell != null;

    return AlertDialog(
      title: Text(_isFloorMode ? 'Выбор стопки' : 'Выбор ячейки'),
      content: SizedBox(
        width: 320,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // cell-manual-floor: переключатель режима хранения.
              SegmentedButton<bool>(
                segments: const [
                  ButtonSegment(
                    value: false,
                    label: Text('Стеллаж'),
                    icon: Icon(Icons.grid_view),
                  ),
                  ButtonSegment(
                    value: true,
                    label: Text('Напольное'),
                    icon: Icon(Icons.layers),
                  ),
                ],
                selected: {_isFloorMode},
                onSelectionChanged: _isLoading
                    ? null
                    : (selection) =>
                          setState(() => _isFloorMode = selection.first),
              ),
              const SizedBox(height: 12),
              if (_isFloorMode)
                FloorPickerTab(
                  service: _zoneService,
                  roomNames: {
                    for (final r in _rooms ?? const <NamedCatalog>[])
                      r.id: r.label,
                  },
                  onChanged: (sel) => setState(() => _floorSelection = sel),
                )
              else
                Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    _buildDropdown<int>(
                      label: 'Комната',
                      items: _rooms,
                      value: _selectedRoom,
                      enabled: !_isLoading,
                      onChanged: (id) {
                        setState(() => _selectedRoom = id);
                        if (id != null) _loadRacks(id);
                      },
                    ),
                    const SizedBox(height: 12),
                    _buildDropdown<int>(
                      label: 'Стеллаж',
                      items: _racks,
                      value: _selectedRack,
                      enabled: !_isLoading && _selectedRoom != null,
                      onChanged: (id) {
                        setState(() => _selectedRack = id);
                        if (id != null) _loadSections(id);
                      },
                    ),
                    const SizedBox(height: 12),
                    _buildDropdown<int>(
                      label: 'Секция',
                      items: _sections,
                      value: _selectedSection,
                      enabled: !_isLoading && _selectedRack != null,
                      onChanged: (id) {
                        setState(() => _selectedSection = id);
                        if (id != null) _loadTiers(id);
                      },
                    ),
                    const SizedBox(height: 12),
                    _buildDropdown<int>(
                      label: 'Ярус',
                      items: _tiers,
                      value: _selectedTier,
                      enabled: !_isLoading && _selectedSection != null,
                      onChanged: (id) {
                        setState(() => _selectedTier = id);
                        if (id != null) _loadCells(id);
                      },
                    ),
                    const SizedBox(height: 12),
                    _buildCellDropdown(),
                    if (_isLoading) ...[
                      const SizedBox(height: 12),
                      const LinearProgressIndicator(),
                    ],
                    if (_error != null) ...[
                      const SizedBox(height: 12),
                      Text(
                        _error!,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ],
                  ],
                ),
            ],
          ),
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Отмена'),
        ),
        FilledButton(
          onPressed: canConfirm
              ? () {
                  if (_isFloorMode) {
                    final sel = _floorSelection!;
                    Navigator.pop(
                      context,
                      PickedLocation.floor(
                        placeId: sel.placeId,
                        address: sel.address,
                      ),
                    );
                  } else {
                    Navigator.pop(context, PickedLocation.cell(_selectedCell!));
                  }
                }
              : null,
          child: const Text('Выбрать'),
        ),
      ],
    );
  }

  Widget _buildDropdown<T>({
    required String label,
    required List<NamedCatalog>? items,
    required int? value,
    required bool enabled,
    required ValueChanged<int?> onChanged,
  }) {
    final bool hasItems = items != null && items.isNotEmpty;
    final bool isReady = enabled && hasItems;
    final String hint;
    if (items == null) {
      hint = 'Загрузка…';
    } else if (!hasItems) {
      hint = 'Нет доступных';
    } else {
      hint = 'Выберите $label'.toLowerCase();
    }

    return DropdownButtonFormField<int>(
      key: ValueKey<(String, int?)>((label, value)),
      initialValue: value,
      isExpanded: true,
      decoration: InputDecoration(
        labelText: label,
        border: const OutlineInputBorder(),
      ),
      hint: Text(hint),
      disabledHint: Text(hint),
      items: isReady
          ? items
                .map(
                  (c) =>
                      DropdownMenuItem<int>(value: c.id, child: Text(c.label)),
                )
                .toList()
          : const [],
      onChanged: isReady ? onChanged : null,
    );
  }

  Widget _buildCellDropdown() {
    final bool hasItems = _cells != null && _cells!.isNotEmpty;
    final bool isReady = !_isLoading && _selectedTier != null && hasItems;
    final String hint;
    if (_cells == null) {
      hint = 'Загрузка…';
    } else if (!hasItems) {
      hint = 'Нет ячеек';
    } else {
      hint = 'Выберите ячейку';
    }

    return DropdownButtonFormField<CellInfo>(
      key: ValueKey('cell:${(_selectedCell?.id) ?? -1}'),
      initialValue: _selectedCell,
      isExpanded: true,
      decoration: const InputDecoration(
        labelText: 'Ячейка',
        border: OutlineInputBorder(),
      ),
      hint: Text(hint),
      disabledHint: Text(hint),
      items: isReady
          ? _cells!
                .map(
                  (c) => DropdownMenuItem<CellInfo>(
                    value: c,
                    child: Text(c.label),
                  ),
                )
                .toList()
          : const [],
      onChanged: isReady
          ? (cell) => setState(() => _selectedCell = cell)
          : null,
    );
  }
}
