/// Помощник размещения на планшете (mobile-sorting-helper).
/// Паритет web SuggestPlacementDialog: скоринг, стопки, Разместить все.
library;

import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../models/placement_suggestion.dart";
import "../services/container_service.dart";

/// PATCH-payload постановки в стопку (паритет web).
Map<String, dynamic> floorPlacePatch(int placeId, int level) => <String, dynamic>{
  "pallet": null,
  "floor_place": placeId,
  "floor_level": level,
  "status": "ACTIVE",
};

/// Ключ группы тар: Н/З · ТИ (паритет web).
String containerGroupKey(SuggestionContainer c) => "${c.wo} · ${c.rt}";

class SuggestPlacementDialog extends StatefulWidget {
  const SuggestPlacementDialog({super.key, required this.containerIds, this.isMove = false});
  final List<int> containerIds;
  final bool isMove;
  @override
  State<SuggestPlacementDialog> createState() => _SuggestPlacementDialogState();
}

class _SuggestPlacementDialogState extends State<SuggestPlacementDialog> {
  PlacementSuggestions? _data;
  bool _loading = true;
  bool _busy = false;
  bool _showAll = false;
  String? _error;
  final Map<int, int> _assigned = {};
  final Map<int, int> _assignedFloor = {};
  final Set<int> _placed = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  ContainerService get _svc => context.read<ContainerService>();

  int get _assignedCount => _assigned.length + _assignedFloor.length;
  int get _remaining => widget.containerIds.length - _placed.length;

  Future<void> _load() async {
    final svc = context.read<ContainerService>();
    setState(() { _loading = true; _error = null; });
    try {
      final d = await svc.fetchSuggestPlacement(widget.containerIds);
      if (!mounted) return;
      setState(() { _data = d; _loading = false; });
    } catch (_) {
      if (!mounted) return;
      setState(() { _error = "Не удалось получить рекомендации."; _loading = false; });
    }
  }

  Future<bool?> _confirm(String text) async {
    return showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text("Подтверждение"),
        content: Text(text),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("Отмена")),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text("Да")),
        ],
      ),
    );
  }

  String _placeLabel(int count) {
    final base = widget.isMove ? "Переместить" : "Разместить";
    return count == 0 ? base : "$base ($count)";
  }

  void _afterPlace() {
    if (_remaining == 0) {
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(widget.isMove ? "Все тары успешно перемещены." : "Все тары успешно размещены.")));
    } else {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(widget.isMove ? "Часть тар перемещена. Остались неразмещенные." : "Часть тар размещена. Остались неразмещенные.")));
      _load();
    }
  }

  Future<void> _placeCell(CellSuggestion s, List<int> ids) async {
    if (ids.isEmpty) return;
    if (widget.isMove) { final ok = await _confirm("Вы уверены, что хотите переместить выбранные тары (${ids.length} шт.) в новую ячейку?"); if (ok != true) return; }
    setState(() => _busy = true);
    try {
      await _svc.bulkPlace(containerIds: ids, cellId: s.cellId);
      if (!mounted) return;
      setState(() { _placed.addAll(ids); _assigned.removeWhere((k, v) => ids.contains(k)); _busy = false; });
      _afterPlace();
    } catch (_) {
      if (mounted) setState(() { _busy = false; _error = "Не удалось разместить тары."; });
    }
  }

  Future<void> _placeFloor(FloorSuggestion f, List<int> ids) async {
    if (ids.isEmpty) return;
    if (widget.isMove) { final ok = await _confirm("Переместить выбранные тары в стопку?"); if (ok != true) return; }
    setState(() => _busy = true);
    try {
      for (var i = 0; i < ids.length; i++) {
        await _svc.update(ids[i], floorPlacePatch(f.placeId, f.freeLevel + i));
      }
      if (!mounted) return;
      setState(() { _placed.addAll(ids); _assignedFloor.removeWhere((k, v) => ids.contains(k)); _busy = false; });
      _afterPlace();
    } catch (_) {
      if (mounted) setState(() { _busy = false; _error = "Не удалось разместить тары в стопку."; });
    }
  }

  Future<void> _placeAll() async {
    final cellGroups = <int, List<int>>{};
    _assigned.forEach((id, cellId) => (cellGroups[cellId] ??= []).add(id));
    final floorGroups = <int, List<int>>{};
    _assignedFloor.forEach((id, placeId) => (floorGroups[placeId] ??= []).add(id));
    if (cellGroups.isEmpty && floorGroups.isEmpty) return;
    if (widget.isMove) { final ok = await _confirm("Вы уверены, что хотите переместить все выбранные тары ($_assignedCount шт.)?"); if (ok != true) return; }
    setState(() => _busy = true);
    try {
      for (final g in cellGroups.entries) {
        await _svc.bulkPlace(containerIds: g.value, cellId: g.key);
      }
      for (final g in floorGroups.entries) {
        final m = _data?.floors.where((x) => x.placeId == g.key) ?? const <FloorSuggestion>[];
        final free = m.isNotEmpty ? m.first.freeLevel : 1;
        for (var i = 0; i < g.value.length; i++) {
          await _svc.update(g.value[i], floorPlacePatch(g.key, free + i));
        }
      }
      if (!mounted) return;
      setState(() { _placed.addAll(cellGroups.values.expand((x) => x)); _placed.addAll(floorGroups.values.expand((x) => x)); _assigned.clear(); _assignedFloor.clear(); _busy = false; });
      _afterPlace();
    } catch (_) {
      if (mounted) setState(() { _busy = false; _error = "Не удалось разместить некоторые тары. Обновите список."; });
    }
  }

  List<int> _selectedForCell(CellSuggestion s) => s.containers.where((c) => _assigned[c.id] == s.cellId && !_placed.contains(c.id)).map((c) => c.id).toList();
  List<SuggestionContainer> _availableForCell(CellSuggestion s) => s.containers.where((c) => !_placed.contains(c.id) && (_assigned[c.id] == null || _assigned[c.id] == s.cellId)).toList();
  List<SuggestionContainer> _availableForFloor(FloorSuggestion f) => f.containers.where((c) => !_placed.contains(c.id) && (_assignedFloor[c.id] == null || _assignedFloor[c.id] == f.placeId)).toList();
  List<int> _selectedForFloor(FloorSuggestion f) => f.containers.where((c) => _assignedFloor[c.id] == f.placeId && !_placed.contains(c.id)).map((c) => c.id).toList();

  List<MapEntry<String, List<SuggestionContainer>>> _groupsOf(CellSuggestion s) {
    final map = <String, List<SuggestionContainer>>{};
    for (final c in _availableForCell(s)) {
      (map[containerGroupKey(c)] ??= []).add(c);
    }
    return map.entries.toList();
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final cells = _data?.cells ?? const <CellSuggestion>[];
    final floors = _data?.floors ?? const <FloorSuggestion>[];
    final floorsFirst = _data?.floorsFirst ?? false;
    final activeCells = cells.where((s) => _availableForCell(s).isNotEmpty).toList();
    final visible = visibleCellSuggestions(activeCells, showAll: _showAll);
    final activeFloors = floors.where((f) => _availableForFloor(f).isNotEmpty).toList();
    final more = activeCells.length - visible.length;
    return AlertDialog(
      title: Row(children: [
        const Expanded(child: Text("Куда поставить?")),
        Chip(label: Text("Распределено: $_assignedCount / Осталось: $_remaining")),
      ]),
      scrollable: true,
      content: SizedBox(
        width: 460,
        child: _loading
            ? const Center(child: CircularProgressIndicator())
            : Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                if (_error != null) Text(_error!, style: TextStyle(color: theme.colorScheme.error)),
                if (!_loading && _remaining == 0) const Text("Все тары успешно распределены по местам!"),
                if (!_loading && _remaining > 0 && visible.isEmpty && activeFloors.isEmpty) const Text("Нет подходящих мест для оставшихся тар."),
                if (floorsFirst) ..._floorBlocks(activeFloors, floorsFirst),
                ..._cellBlocks(visible, floorsFirst),
                if (!floorsFirst) ..._floorBlocks(activeFloors, floorsFirst),
                if (more > 0 && !_showAll) TextButton(onPressed: () => setState(() => _showAll = true), child: Text("Показать остальные варианты ($more)")),
                if (_showAll && activeCells.length > 3) TextButton(onPressed: () => setState(() => _showAll = false), child: const Text("Свернуть")),
              ]),
      ),
      actions: [
        TextButton(onPressed: _busy ? null : () => Navigator.pop(context), child: const Text("Закрыть")),
        FilledButton(onPressed: _busy || _assignedCount == 0 ? null : () => _placeAll(), child: Text("Разместить все ($_assignedCount)")),
      ],
    );
  }

  List<Widget> _floorBlocks(List<FloorSuggestion> floors, bool floorsFirst) => [
    for (var i = 0; i < floors.length; i++)
      Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(child: Text(floors[i].address, style: Theme.of(context).textTheme.titleMedium)),
          if (floorsFirst && i == 0) const Chip(label: Text("Лучший вариант")),
          Chip(label: Text("Свободный ярус: ${floors[i].freeLevel}")),
        ]),
        Text(floors[i].reason, style: Theme.of(context).textTheme.bodySmall),
        Wrap(spacing: 8, children: [
          for (final c in _availableForFloor(floors[i]))
            FilterChip(label: Text("№ ${c.number}"), selected: _assignedFloor[c.id] == floors[i].placeId, onSelected: (v) => setState(() { if (v) { _assignedFloor[c.id] = floors[i].placeId; } else { _assignedFloor.remove(c.id); } })),
        ]),
        Align(alignment: Alignment.centerRight, child: FilledButton(onPressed: _busy || _selectedForFloor(floors[i]).isEmpty ? null : () => _placeFloor(floors[i], _selectedForFloor(floors[i])), child: Text(_placeLabel(_selectedForFloor(floors[i]).length)))),
      ]))),
  ];

  List<Widget> _cellBlocks(List<CellSuggestion> cells, bool floorsFirst) => [
    for (var i = 0; i < cells.length; i++)
      Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Expanded(child: Text(cells[i].fullAddress, style: Theme.of(context).textTheme.titleMedium)),
          if (i == 0 && !floorsFirst) const Chip(label: Text("Лучший вариант")),
          Chip(label: Text("Заполнено: ${cells[i].capacityUsed + _selectedForCell(cells[i]).length} / ${cells[i].capacityMax}")),
        ]),
        Text(cells[i].reason, style: Theme.of(context).textTheme.bodySmall),
        CheckboxListTile(dense: true, value: _availableForCell(cells[i]).isNotEmpty && _availableForCell(cells[i]).every((c) => _assigned[c.id] == cells[i].cellId), title: const Text("Выбрать все доступные тары"), onChanged: (v) => setState(() { for (final c in _availableForCell(cells[i])) { if (v == true) { _assigned[c.id] = cells[i].cellId; } else { _assigned.remove(c.id); } } })),
        for (final g in _groupsOf(cells[i]))
          Padding(padding: const EdgeInsets.only(top: 6), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(g.key, style: Theme.of(context).textTheme.labelMedium),
            Wrap(spacing: 8, children: [
              for (final c in g.value)
                FilterChip(label: Text("№ ${c.number}"), selected: _assigned[c.id] == cells[i].cellId, onSelected: (v) => setState(() { if (v) { _assigned[c.id] = cells[i].cellId; } else { _assigned.remove(c.id); } })),
            ]),
          ])),
        Align(alignment: Alignment.centerRight, child: FilledButton(onPressed: _busy || _selectedForCell(cells[i]).isEmpty ? null : () => _placeCell(cells[i], _selectedForCell(cells[i])), child: Text(_placeLabel(_selectedForCell(cells[i]).length)))),
      ]))),
  ];
}
