/// Экран «Топология» (topology-ux-mobile + cell-card-ui-mobile
/// + topology-cell-select-mobile).
///
/// Дерево комната→стеллаж→секция→ярус предзагружается при входе
/// (спиннер), раскрытие мгновенное. Ячейки выбранного яруса — плиткой
/// в паритете с веб-карточкой. Долгое нажатие на плитку — режим
/// выделения (галочки, шапка «Выбрано: N» + «Печать QR»/«Снять»);
/// «Печать QR» скачивает пакетный PDF (qr-batch) и открывает вьювер.
/// Тап по плитке вне режима — шторка с деталями ячейки и тарой.
/// «+» на узле дерева создаёт ребёнка (офлайн через sync_queue).
library;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../models/catalog.dart';
import '../models/container.dart' as model;
import '../services/catalog_service.dart';
import '../services/container_service.dart';
import '../widgets/catalog_create_dialog.dart';
import '../widgets/cell_widgets.dart';
import '../services/qr_parser.dart';
import '../utils/cell_label.dart';
import '../utils/container_search.dart';
import '../utils/pallet_remove_payload.dart';
import '../utils/scheme_level.dart';
import '../utils/scheme_rows.dart';
import '../utils/topology_anchor.dart';
import '../utils/zone_confirm_texts.dart';
import '../utils/zone_view_level.dart';
import '../widgets/topology_scheme.dart';
import '../widgets/zone_scheme_view.dart';
import '../widgets/zone_entity_dialog.dart';
import '../widgets/place_card_sheet.dart';
import '../widgets/place_container_dialog.dart';
import '../models/zone.dart';
import '../providers/auth_provider.dart';
import '../services/zone_service.dart';
import '../widgets/qr_payload_scanner.dart';
import 'container_detail_screen.dart';

class TopologyScreen extends StatefulWidget {
  const TopologyScreen({super.key, this.initialCellId});

  /// mobile-registry-p1: открыть эту ячейку при входе (якорь из реестра).
  final int? initialCellId;

  @override
  State<TopologyScreen> createState() => _TopologyScreenState();
}

class _TopologyScreenState extends State<TopologyScreen> {
  List<NamedCatalog> _rooms = const [];
  final Map<int, List<NamedCatalog>> _racks = {};
  final Map<int, List<NamedCatalog>> _sections = {};
  final Map<int, List<NamedCatalog>> _tiers = {};
  List<CellInfo> _cells = const [];
  List<Zone> _zones = const [];
  List<ZoneRow> _zoneRows = const [];
  List<model.Container> _cellContainers = const [];

  bool _selecting = false;
  final Set<int> _selected = {};
  final Set<String> _expanded = {};

  int? _tierId;
  int? _cellId;
  bool _initialLoading = true;
  bool _cellsLoading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadTree();
  }

  CatalogService get _catalog => context.read<CatalogService>();
  ContainerService get _containers => context.read<ContainerService>();

  /// Предзагрузка всего дерева: раскрытие потом мгновенное.
  Future<void> _loadTree() async {
    setState(() {
      _initialLoading = true;
      _error = null;
    });
    try {
      final rooms = await _catalog.fetchRooms();
      final racks = <int, List<NamedCatalog>>{};
      final sections = <int, List<NamedCatalog>>{};
      final tiers = <int, List<NamedCatalog>>{};
      await Future.wait(
        rooms.map((room) async {
          final rr = await _catalog.fetchRacks(room.id);
          racks[room.id] = rr;
          await Future.wait(
            rr.map((rack) async {
              final ss = await _catalog.fetchSections(rack.id);
              sections[rack.id] = ss;
              await Future.wait(
                ss.map((section) async {
                  tiers[section.id] = await _catalog.fetchTiers(section.id);
                }),
              );
            }),
          );
        }),
      );
      if (!mounted) return;
      setState(() {
        _rooms = rooms;
        _racks
          ..clear()
          ..addAll(racks);
        _sections
          ..clear()
          ..addAll(sections);
        _tiers
          ..clear()
          ..addAll(tiers);
        _initialLoading = false;
      });
      if (widget.initialCellId != null) await _goToCell(widget.initialCellId!);
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = 'Не удалось загрузить: $e';
          _initialLoading = false;
        });
      }
    }
  }

  Future<void> _loadCells(int tierId) async {
    setState(() {
      _cellsLoading = true;
      _cellId = null;
      _cellContainers = const [];
      _selecting = false;
      _selected.clear();
    });
    try {
      final cells = await _catalog.fetchCellsDetailed(tierId);
      if (mounted) setState(() => _cells = cells);
    } catch (e) {
      if (mounted) setState(() => _error = 'Не удалось загрузить: $e');
    } finally {
      if (mounted) setState(() => _cellsLoading = false);
    }
  }

  Future<void> _loadCellContainers(int cellId) async {
    try {
      final palletId = await _containers.fetchPalletIdByCell(cellId);
      if (palletId == null) {
        if (mounted) setState(() => _cellContainers = const []);
        return;
      }
      final page = await _containers.fetchList(
        palletId: palletId,
        pageSize: 200,
      );
      if (mounted) setState(() => _cellContainers = page.items);
    } catch (e) {
      if (mounted) setState(() => _error = 'Не удалось загрузить: $e');
    }
  }

  Future<void> _create(String kind, List<NamedCatalog> parents) async {
    final created = await showDialog<Object>(
      context: context,
      builder: (_) => CatalogCreateDialog(kind: kind, parents: parents),
    );
    if (!mounted || created == null) return;
    await _loadTree();
    if (_tierId != null) await _loadCells(_tierId!);
  }

  /// Копирование адреса ячейки в буфер + SnackBar.
  Future<void> _copyAddress(String address) async {
    await Clipboard.setData(ClipboardData(text: address));
    if (!mounted) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(const SnackBar(content: Text('Скопировано')));
  }

  /// mobile-registry-p1: якорь ячейки — раскрыть путь и открыть шторку.
  Future<void> _goToCell(int cellId) async {
    try {
      final cell = await _catalog.fetchCell(cellId);
      if (!mounted) return;
      final path = topologyAnchorPath(
        tierId: cell.tier,
        racksByRoom: _racks.map((k, v) => MapEntry(k, v.map((e) => e.id).toList())),
        sectionsByRack: _sections.map((k, v) => MapEntry(k, v.map((e) => e.id).toList())),
        tiersBySection: _tiers.map((k, v) => MapEntry(k, v.map((e) => e.id).toList())),
      );
      setState(() {
        if (path != null) {
          _expanded.add(['room-', path.room.toString()].join(''));
          _expanded.add(['rack-', path.rack.toString()].join(''));
          _expanded.add(['section-', path.section.toString()].join(''));
        }
        _tierId = cell.tier;
        _selKind = 'tier';
        _selId = cell.tier;
      });
      await _loadCells(cell.tier);
      await _openCell(cell);
    } catch (_) {
      if (mounted) setState(() => _error = 'Не удалось открыть ячейку.');
    }
  }

  /// Сканировать QR и перейти: ячейка → её ярус + шторка.
  Future<void> _scanAndGo() async {
    final raw = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const QrPayloadScannerPage()),
    );
    if (raw == null || !mounted) return;
    final parsed = parseQrPayload(raw);
    final cellId = parsed.isValid && parsed.type == QrEntityType.cell
        ? parsed.id
        : bareCellId(raw);
    if (cellId == null && !parsed.isValid) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(parsed.error ?? 'Неверный QR.')),
      );
      return;
    }
    if (cellId != null) {
      final cell = await _catalog.fetchCell(cellId);
      if (!mounted) return;
      setState(() { _tierId = cell.tier; _selKind = 'tier'; _selId = cell.tier; });
      await _loadCells(cell.tier);
      await _openCell(cell);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Пока поддерживается только QR ячейки.')),
      );
    }
  }

  /// Долгое нажатие: вход в режим выделения и выбор ячейки.
  void _startSelecting(CellInfo cell) {
    setState(() {
      _selecting = true;
      _selected.add(cell.id);
    });
  }

  /// Тап в режиме выделения: переключить выбор ячейки.
  void _toggleSelected(CellInfo cell) {
    setState(() {
      if (_selected.contains(cell.id)) {
        _selected.remove(cell.id);
      } else {
        _selected.add(cell.id);
      }
    });
  }

  void _stopSelecting() {
    setState(() {
      _selecting = false;
      _selected.clear();
    });
  }

  /// Пакетный QR выделенных ячеек: PDF через qr-batch + вьювер.
  Future<void> _printSelectedQr() async {
    if (_selected.isEmpty) return;
    final ok = await _catalog.openCellsBatchQrPdf(_selected.toList());
    if (!ok && mounted) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Не удалось открыть PDF.')));
    }
  }

  /// Тап по плитке вне режима выделения: шторка детали ячейки.
  Future<void> _openCell(CellInfo cell) async {
    setState(() => _cellId = cell.id);
    await _loadCellContainers(cell.id);
    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.6,
        maxChildSize: 0.9,
        builder: (ctx2, scroll) {
          final t = Theme.of(ctx2);
          var query = '';
          return StatefulBuilder(builder: (ctx3, setSheet) => ListView(
            controller: scroll,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.grey.shade300,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Text(
                ['Ячейка', cell.label].join(' · '),
                style: t.textTheme.titleMedium,
              ),
              const SizedBox(height: 8),
              cellMeta(cell, t),
              const SizedBox(height: 16),
              Text('Тара в ячейке', style: t.textTheme.titleMedium),
              const SizedBox(height: 8),
              TextField(decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Поиск по номеру, Н/З или ТИ...'), onChanged: (v) => setSheet(() => query = v)),
              const SizedBox(height: 8),
              if (_cellContainers.isEmpty)
                Text('Ячейка пуста.', style: t.textTheme.bodySmall)
              else if (_cellContainers.where((c) => containerSearchMatch(query, number: c.containerNumber, workOrder: c.draftWorkOrderCoded, research: c.draftResearchTypeName)).isEmpty)
                Text('Ничего не найдено.', style: t.textTheme.bodySmall)
              else
                ..._cellContainers.where((c) => containerSearchMatch(query, number: c.containerNumber, workOrder: c.draftWorkOrderCoded, research: c.draftResearchTypeName)).map(
                  (c) => containerRow(c, onOpen: () { Navigator.pop(ctx); _openContainer(c); }, onMove: () { Navigator.pop(ctx); _moveContainerById(c.id); }, onRemove: () { Navigator.pop(ctx); _removeFromPallet(c); }),
                ),
            ],
          ));
        },
      ),
    );
  }

  /// пачка B: снять тару с поддона (паритет web CellContentsDialog).
  Future<void> _removeFromPallet(model.Container c) async {
    final label = placeContainerLabel(c.containerNumber, c.id);
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Убрать с поддона'),
        content: Text(palletRemoveConfirm(label)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Отмена')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Убрать')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    try {
      await _containers.update(c.id, palletRemovePayload());
      final id = _cellId;
      if (id != null) await _loadCellContainers(id);
    } catch (_) {
      if (mounted) setState(() => _error = 'Не удалось убрать тару с поддона.');
    }
  }

  /// mobile-cell-container-view: тап по таре из ячейки → карточка с содержимым.
  Future<void> _openContainer(model.Container c) async {
    await Navigator.of(context).push(
      MaterialPageRoute(builder: (_) => ContainerDetailScreen(container: c)),
    );
    if (_cellId != null) await _loadCellContainers(_cellId!);
  }

  /// zones-mobile заход 4: зоны комнаты деревом (как веб).
  Future<void> _loadZonesData() async {
    try {
      final svc = ZoneService(api: context.read<AuthProvider>().service.apiClient);
      final z = await svc.fetchZones();
      final r = await svc.fetchZoneRows();
      if (mounted) setState(() { _zones = z; _zoneRows = r; });
    } catch (_) {}
  }

  Future<void> _createZoneEntity(String kind, int parentId) async {
    final msg = await showDialog<String>(context: context, builder: (_) => ZoneEntityDialog(kind: kind, parentId: parentId, initialCode: kind == 'floor-place' ? nextPlaceCode(_zoneScheme, parentId) : null));
    if (!mounted || msg == null) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    await _loadZonesData();
    if (_zoneScheme != null) await _loadZoneScheme(_zoneScheme!.id);
  }

  /// Перечитать зоны и схему выбранной зоны после правки/удаления.
  Future<void> _reloadZoneViews() async {
    await _loadZonesData();
    final zid = _zoneScheme?.id;
    if (zid != null) await _loadZoneScheme(zid);
  }

  Future<void> _editZoneEntity(Zone z) async {
    final msg = await showDialog<String>(context: context, builder: (_) => ZoneEntityDialog(kind: 'zone', parentId: z.room, entityId: z.id, initialCode: z.code, initialName: z.name, initialDescription: z.description));
    if (!mounted || msg == null) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    await _reloadZoneViews();
  }

  Future<void> _deleteZoneEntity(Zone z) async {
    final ok = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(title: Text(zoneDeleteTitle('zone')), content: Text(zoneDeleteContent('zone', z.code)), actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Отмена')), FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Удалить'))]));
    if (ok != true || !mounted) return;
    try {
      await ZoneService(api: context.read<AuthProvider>().service.apiClient).deleteZoneEntity('zone', z.id);
      if (!mounted) return;
      if (_selKind == 'zone' && _selId == z.id) setState(() { _zoneScheme = null; _zoneRow = null; });
      await _reloadZoneViews();
    } catch (_) {
      if (mounted) setState(() => _error = 'Не удалось удалить зону.');
    }
  }

  Future<void> _editRowEntity(ZoneRow r) async {
    final msg = await showDialog<String>(context: context, builder: (_) => ZoneEntityDialog(kind: 'zone-row', parentId: r.zone, entityId: r.id, initialCode: r.code, initialOrientation: r.orientation, initialDescription: r.description));
    if (!mounted || msg == null) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    await _reloadZoneViews();
  }

  Future<void> _deleteRowEntity(ZoneRow r) async {
    final ok = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(title: Text(zoneDeleteTitle('zone-row')), content: Text(zoneDeleteContent('zone-row', r.code)), actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Отмена')), FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Удалить'))]));
    if (ok != true || !mounted) return;
    try {
      await ZoneService(api: context.read<AuthProvider>().service.apiClient).deleteZoneEntity('zone-row', r.id);
      if (!mounted) return;
      if (_selKind == 'row' && _selId == r.id) setState(() { _zoneRow = null; });
      await _reloadZoneViews();
    } catch (_) {
      if (mounted) setState(() => _error = 'Не удалось удалить ряд.');
    }
  }

  Future<void> _editPlaceEntity(ZoneSchemePlace p) async {
    final msg = await showDialog<String>(context: context, builder: (_) => ZoneEntityDialog(kind: 'floor-place', parentId: _zoneRow?.id ?? 0, entityId: p.id, initialCode: p.code.toString(), initialDescription: p.description));
    if (!mounted || msg == null) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    await _reloadZoneViews();
  }

  Future<void> _deletePlaceEntity(ZoneSchemePlace p) async {
    final ok = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(title: Text(zoneDeleteTitle('floor-place')), content: Text(zoneDeleteContent('floor-place', p.code.toString())), actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Отмена')), FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Удалить'))]));
    if (ok != true || !mounted) return;
    try {
      await ZoneService(api: context.read<AuthProvider>().service.apiClient).deleteZoneEntity('floor-place', p.id);
      if (!mounted) return;
      await _reloadZoneViews();
    } catch (_) {
      if (mounted) setState(() => _error = 'Не удалось удалить стопку.');
    }
  }

  Iterable<Widget> _zoneNodes(int roomId) {
    return _zones.where((z) => z.room == roomId).map((z) => _node(
      nodeKey: 'zone-${z.id}',
      label: ['Зона', z.code].join(' · '),
      depth: 1,
      selected: _selKind == 'zone' && _selId == z.id,
      onSelect: () {
        setState(() { _selKind = 'zone'; _selId = z.id; _zoneRow = null; _zonePlace = null; _expanded.add(['zone-', z.id.toString()].join('')); });
        _loadZoneScheme(z.id);
      },
      onAdd: () => _createZoneEntity('zone-row', z.id),
      onEdit: () => _editZoneEntity(z),
      onDelete: () => _deleteZoneEntity(z),
      children: _zoneRows.where((r) => r.zone == z.id).map((r) => _node(
        nodeKey: ['row-', r.id.toString()].join(''),
        label: ['Ряд', r.code].join(' · '),
        depth: 2,
        selected: _selKind == 'row' && _selId == r.id,
        onSelect: () {
          setState(() { _selKind = 'row'; _selId = r.id; _zoneRow = null; _expanded.add(['row-', r.id.toString()].join('')); });
          _loadZoneScheme(z.id);
        },
        onAdd: () => _createZoneEntity('floor-place', r.id),
        onEdit: () => _editRowEntity(r),
        onDelete: () => _deleteRowEntity(r),
        children: _selKind == 'row' && _selId == r.id && _zoneRow != null
            ? _zoneRow!.places.map((p) => ListTile(
                dense: true,
                contentPadding: const EdgeInsets.only(left: 56, right: 4),
                title: Text(['Стопка ', p.code.toString()].join('')),
                subtitle: p.description.isEmpty ? null : Text(p.description, style: const TextStyle(fontSize: 11, color: Colors.black54)),
                trailing: Row(mainAxisSize: MainAxisSize.min, children: [
                  IconButton(tooltip: 'Правка', visualDensity: VisualDensity.compact, icon: const Icon(Icons.edit_outlined), onPressed: () => _editPlaceEntity(p)),
                  IconButton(tooltip: 'Удалить', visualDensity: VisualDensity.compact, icon: const Icon(Icons.delete_outline), onPressed: () => _deletePlaceEntity(p)),
                  IconButton(tooltip: 'Создать стопку', visualDensity: VisualDensity.compact, icon: const Icon(Icons.add_circle_outline), onPressed: () => _createZoneEntity('floor-place', r.id)),
                ]),
                onTap: () => _zoneLevelInfo(p, null),
              )).toList()
            : const [],
      )).toList(),
    ));
  }

  /// Узел дерева: тап = выделение уровня, шеврон справа = раскрытие.
  Widget _node({required String nodeKey, required String label, required int depth, required bool selected, required VoidCallback onSelect, VoidCallback? onAdd, VoidCallback? onEdit, VoidCallback? onDelete, List<Widget> children = const []}) {
    final open = _expanded.contains(nodeKey);
    return Column(children: [
      ListTile(
        dense: true,
        contentPadding: EdgeInsets.only(left: 8.0 + depth * 16, right: 4),
        selected: selected,
        selectedTileColor: Theme.of(context).colorScheme.inversePrimary,
        title: Text(label, overflow: TextOverflow.ellipsis),
        onTap: onSelect,
        trailing: Row(mainAxisSize: MainAxisSize.min, children: [
          if (onEdit != null) IconButton(tooltip: 'Правка', visualDensity: VisualDensity.compact, icon: const Icon(Icons.edit_outlined), onPressed: onEdit),
          if (onDelete != null) IconButton(tooltip: 'Удалить', visualDensity: VisualDensity.compact, icon: const Icon(Icons.delete_outline), onPressed: onDelete),
          if (onAdd != null) IconButton(tooltip: 'Создать', visualDensity: VisualDensity.compact, icon: const Icon(Icons.add_circle_outline), onPressed: onAdd),
          if (children.isNotEmpty) IconButton(tooltip: open ? 'Свернуть' : 'Раскрыть', visualDensity: VisualDensity.compact, icon: Icon(open ? Icons.expand_less : Icons.expand_more), onPressed: () => setState(() { if (open) { _expanded.remove(nodeKey); } else { _expanded.add(nodeKey); } })),
        ]),
      ),
      if (open) ...children,
    ]);
  }

  Future<void> _loadZoneScheme(int zoneId) async {
    try {
      final svc = ZoneService(api: context.read<AuthProvider>().service.apiClient);
      final sc = await svc.fetchZoneScheme(zoneId);
      if (mounted) setState(() { _zoneScheme = sc; if (_selKind == 'row' && _selId != null) { final m = sc.rows.where((x) => x.id == _selId); _zoneRow = m.isNotEmpty ? m.first : null; } });
    } catch (_) {}
  }

  void _pickZoneRow(ZoneSchemeRow r) {
    final pick = rowPick(r.id);
    setState(() { _zoneRow = r; _selKind = 'row'; _selId = r.id; _zonePlace = null; _zoneLevel = pick.level; });
  }

  Future<void> _openContainerById(int id) async {
    final c = await _containers.fetchById(id);
    if (!mounted) return;
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => ContainerDetailScreen(container: c)));
    if (_zoneScheme != null) await _loadZoneScheme(_zoneScheme!.id);
  }

  Future<void> _moveContainerById(int id) async {
    await showDialog<void>(context: context, builder: (_) => PlaceContainerDialog(containerId: id));
    if (_zoneScheme != null) await _loadZoneScheme(_zoneScheme!.id);
  }

  Future<void> _removeContainerById(int id, String label, int placeCode) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Убрать с места'),
        content: Text('Убрать тару $label со стопки $placeCode? Она вернётся в статус «Ожидает размещения».'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Отмена')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Убрать')),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    try {
      await _containers.update(id, placeRemovePayload());
      if (_zoneScheme != null) await _loadZoneScheme(_zoneScheme!.id);
    } catch (_) {
      if (mounted) setState(() => _error = 'Не удалось убрать тару с места.');
    }
  }

  void _zoneLevelInfo(ZoneSchemePlace p, ZoneSchemeLevel? l) {
    final z = _zones.where((x) => x.id == (_zoneScheme?.id ?? -1));
    final room = z.isNotEmpty ? _rooms.where((r) => r.id == z.first.room) : const <NamedCatalog>[];
    final address = [room.isNotEmpty ? room.first.label : '', z.isNotEmpty ? z.first.code : '', _zoneRow?.code ?? '', p.code.toString()].where((x) => x.isNotEmpty).join(' / ');
    showDialog<void>(
      context: context,
      builder: (ctx) => PlaceCardSheet(
        address: address,
        place: p,
        onOpen: (id) { Navigator.pop(ctx); _openContainerById(id); },
        onMove: (id) { Navigator.pop(ctx); _moveContainerById(id); },
        onRemove: (id, label) { Navigator.pop(ctx); _removeContainerById(id, label, p.code); },
        onEditPlace: () { Navigator.pop(ctx); _editPlaceEntity(p); },
        onDeletePlace: () { Navigator.pop(ctx); _deletePlaceEntity(p); },
      ),
    );
  }

  /// Подпись состояния ячейки (как в вебе).
  String _stateLabel(CellInfo cell) {
    if (cell.isActive == false) return 'Отключена';
    if (cell.containersCount > 0) {
      final limit = cell.capacityLimit;
      final suffix = (limit != null && limit > 0)
          ? ['/', limit.toString()].join('')
          : '';
      return ['Занята ', cell.containersCount.toString(), suffix].join('');
    }
    return 'Свободна';
  }

  Color _stateBg(CellInfo cell) {
    if (cell.isActive == false) return Colors.red.shade50;
    if (cell.containersCount > 0) return Colors.green.shade700;
    return Colors.grey.shade100;
  }

  Color _stateFg(CellInfo cell) {
    if (cell.isActive == false) return Colors.red.shade700;
    if (cell.containersCount > 0) return Colors.white;
    return Colors.grey.shade700;
  }

  /// «Секция X · Ярус Y» из полного адреса.
  String _sectionTierLabel(CellInfo cell) {
    return sectionTierLabel(
      sectionCode: cell.sectionCode,
      tierCode: cell.tierCode,
      fullAddress: cell.fullAddress,
    );
  }

  /// Ячейки яруса в числовом порядке (слева→направо).
  List<CellInfo> _orderedCells() {
    final list = List<CellInfo>.from(_cells);
    list.sort((a, b) => _intCode(a.label).compareTo(_intCode(b.label)));
    return list;
  }

  int _intCode(String s) => int.tryParse(s) ?? 0;

  /// Цвет заливки мини-схемы (палитра как в вебе).
  Color _occupancyColor(CellInfo cell) {
    if (cell.isActive == false) return Colors.grey;
    if (cell.containersCount <= 0) return const Color(0xFFBDBDBD);
    final limit = cell.capacityLimit;
    if (limit != null && limit > 0) {
      if (cell.containersCount >= limit) return const Color(0xFFE8112D);
      if (cell.containersCount >= limit * 0.7) return const Color(0xFFF2E500);
    }
    return const Color(0xFF2EB84C);
  }

  /// Ячейки для схемы: sectionId → tierId → cells.
  final Map<int, Map<int, List<CellInfo>>> _schemeCells = {};
  NamedCatalog? _schemeRack;
  NamedCatalog? _schemeSection;
  RackSchemeLevel? _schemeLevel;
  bool _tierSlice = false;
  String? _selKind;
  int? _selId;
  ZoneScheme? _zoneScheme;
  ZoneSchemeRow? _zoneRow;
  ZoneSchemePlace? _zonePlace;
  ZoneViewLevel? _zoneLevel;

  Future<void> _loadSchemeSection(int sectionId) async {
    if (_schemeCells.containsKey(sectionId)) return;
    final tiers = _tiers[sectionId] ?? await _catalog.fetchTiers(sectionId);
    final map = <int, List<CellInfo>>{};
    for (final t in tiers) {
      map[t.id] = await _catalog.fetchCellsDetailed(t.id);
    }
    if (!mounted) return;
    setState(() => _schemeCells[sectionId] = map);
  }

  Future<void> _loadSchemeRack(int rackId) async {
    for (final s in (_sections[rackId] ?? const <NamedCatalog>[])) {
      await _loadSchemeSection(s.id);
    }
  }

  Widget _sectionScheme(NamedCatalog section) {
    final byTier = _schemeCells[section.id];
    if (byTier == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      child: TopologyScheme(
        groups: [SchemeGroup(label: '', sectionId: section.id, rows: buildSchemeRows(_tiers[section.id] ?? const [], byTier))],
        currentCellId: _cellId,
        currentSectionId: section.id,
        currentTierId: _tierId,
        onPickSection: _pickSectionFromScheme,
        onPickTier: _pickTierFromScheme,
        onPickCell: (c) {
          setState(() { _tierId = c.tier; _selKind = 'tier'; _selId = c.tier; });
          _loadCells(c.tier);
          _openCell(c);
        },
      ),
    );
  }

  Widget _rackScheme(NamedCatalog rack) {
    final groups = <SchemeGroup>[];
    for (final s in (_sections[rack.id] ?? const <NamedCatalog>[])) {
      final byTier = _schemeCells[s.id];
      if (byTier == null) continue;
      groups.add(SchemeGroup(sectionId: s.id, label: ['Секция', s.label].join(' · '), rows: buildSchemeRows(_tiers[s.id] ?? const [], byTier)));
    }
    if (groups.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      child: TopologyScheme(groups: groups, currentCellId: _cellId, currentSectionId: _schemeSection?.id, currentTierId: _tierId, onPickSection: _pickSectionFromScheme, onPickTier: _pickTierFromScheme, onPickCell: (c) {
        setState(() { _tierId = c.tier; _selKind = 'tier'; _selId = c.tier; });
        _loadCells(c.tier);
        _openCell(c);
      }),
    );
  }

  /// Выбор уровня большой схемы (mobile-scheme-levels).
  RackSelection get _rackSelection => RackSelection(rackId: _schemeRack?.id, sectionId: _schemeSection?.id, tierId: _tierId);

  RackSchemeLevel? get _effectiveLevel => clampRackLevel(_schemeLevel, _rackSelection);

  /// Переключатель Стеллаж|Секция|Ярус: недоступные уровни приглушены.
  Widget _levelSwitcher() {
    final avail = availableRackLevels(_rackSelection);
    if (avail.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Wrap(
        spacing: 8,
        children: RackSchemeLevel.values.map((l) => ChoiceChip(label: Text(kRackSchemeLevelLabels[l]!), selected: _effectiveLevel == l, onSelected: avail.contains(l) ? (_) => setState(() { _schemeLevel = l; if (l != RackSchemeLevel.tier) _tierSlice = false; }) : null)).toList(),
      ),
    );
  }

  /// Схема выбранного уровня; клетки яруса показываются под схемой.
  Widget _schemeByLevel() {
    final level = _effectiveLevel;
    if (level == RackSchemeLevel.rack && _schemeRack != null) return _rackScheme(_schemeRack!);
    if (level == RackSchemeLevel.section && _schemeSection != null) return _sectionScheme(_schemeSection!);
    if (level == RackSchemeLevel.tier) return _tierScheme();
    return const SizedBox.shrink();
  }

  /// Клик по подписи секции на схеме: выбрать её в дереве.
  void _pickSectionFromScheme(int sectionId) {
    NamedCatalog? found;
    for (final list in _sections.values) {
      for (final s in list) {
        if (s.id == sectionId) found = s;
      }
    }
    final section = found;
    if (section == null) return;
    if (_tierSlice && _tierId != null) {
      final code = _codeOfTier(_tierId!);
      final target = code == null ? null : sameTierInSection(_rackTierRefs, sectionId, code);
      setState(() {
        _selKind = target == null ? 'section' : 'tier';
        _selId = target ?? sectionId;
        _schemeSection = section;
        _tierId = target;
        _schemeLevel = target == null ? RackSchemeLevel.section : RackSchemeLevel.tier;
        _tierSlice = false;
        _expanded.add(['section-', sectionId.toString()].join(''));
      });
      _loadSchemeSection(sectionId);
      if (target != null) _loadCells(target);
      return;
    }
    setState(() {
      _selKind = 'section';
      _selId = sectionId;
      _schemeSection = section;
      _tierId = null;
      _schemeLevel = RackSchemeLevel.section;
      _expanded.add(['section-', sectionId.toString()].join(''));
    });
    _loadSchemeSection(sectionId);
  }

  /// Клик по метке яруса на схеме: выбрать ярус в дереве.
  void _pickTierFromScheme(int tierId) {
    int? foundSection;
    for (final entry in _tiers.entries) {
      for (final t in entry.value) {
        if (t.id == tierId) foundSection = entry.key;
      }
    }
    final sectionId = foundSection;
    if (sectionId == null) return;
    final current = _schemeSection;
    if (current != null && !_tierSlice) {
      final code = _codeOfTier(tierId);
      final target = code == null ? null : sameTierInSection(_rackTierRefs, current.id, code);
      final chosen = target ?? tierId;
      setState(() {
        _tierId = chosen;
        _selKind = 'tier';
        _selId = chosen;
        _schemeLevel = RackSchemeLevel.tier;
        _tierSlice = false;
        _expanded.add(['section-', current.id.toString()].join(''));
      });
      _loadCells(chosen);
      return;
    }
    NamedCatalog? found;
    for (final list in _sections.values) {
      for (final s in list) {
        if (s.id == sectionId) found = s;
      }
    }
    final section = found;
    setState(() {
      _tierId = tierId;
      _selKind = 'tier';
      _selId = tierId;
      if (section != null) _schemeSection = section;
      _schemeLevel = RackSchemeLevel.tier;
      _tierSlice = true;
      _expanded.add(['section-', sectionId.toString()].join(''));
    });
    _loadCells(tierId);
    final rack = _schemeRack;
    if (rack != null) _loadSchemeRack(rack.id);
  }

  /// Код яруса по id (для среза и пересечения).
  String? _codeOfTier(int tierId) {
    for (final list in _tiers.values) {
      for (final t in list) {
        if (t.id == tierId) return t.label;
      }
    }
    return null;
  }

  /// Ярусы стеллажа в виде TierRef.
  List<TierRef> get _rackTierRefs {
    final rack = _schemeRack;
    if (rack == null) return const [];
    final out = <TierRef>[];
    for (final s in (_sections[rack.id] ?? const <NamedCatalog>[])) {
      for (final t in (_tiers[s.id] ?? const <NamedCatalog>[])) {
        out.add(TierRef(id: t.id, section: s.id, code: t.label));
      }
    }
    return out;
  }

  /// Схема яруса: срез по всем секциям либо пересечение с выбранной.
  Widget _tierScheme() {
    final tierId = _tierId;
    if (tierId == null) return const SizedBox.shrink();
    final code = _codeOfTier(tierId);
    if (code == null) return const SizedBox.shrink();
    final rack = _schemeRack;
    final section = _schemeSection;
    final groups = <SchemeGroup>[];
    if (_tierSlice && rack != null) {
      for (final s in (_sections[rack.id] ?? const <NamedCatalog>[])) {
        final byTier = _schemeCells[s.id];
        if (byTier == null) continue;
        final same = sameTierInSection(_rackTierRefs, s.id, code);
        if (same == null) continue;
        final tiers = (_tiers[s.id] ?? const <NamedCatalog>[]).where((x) => x.id == same).toList();
        groups.add(SchemeGroup(sectionId: s.id, label: ['Секция', s.label].join(' · '), rows: buildSchemeRows(tiers, byTier)));
      }
    } else if (section != null) {
      final tiers = (_tiers[section.id] ?? const <NamedCatalog>[]).where((x) => x.id == tierId).toList();
      groups.add(SchemeGroup(sectionId: section.id, label: '', rows: buildSchemeRows(tiers, {tierId: _cells})));
    }
    if (groups.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      child: TopologyScheme(
        groups: groups,
        currentCellId: _cellId,
        currentSectionId: section?.id,
        currentTierId: tierId,
        onPickCell: (c) {
          setState(() { _tierId = c.tier; _selKind = 'tier'; _selId = c.tier; _tierSlice = false; });
          _loadCells(c.tier);
          _openCell(c);
        },
        onPickSection: _pickSectionFromScheme,
        onPickTier: _pickTierFromScheme,
      ),
    );
  }

  /// Выбор уровня зонной схемы (mobile-scheme-levels).
  ZoneSelection get _zoneSelection => ZoneSelection(zoneId: _zoneScheme?.id, rowId: _zoneRow?.id, placeId: _zonePlace?.id);

  ZoneViewLevel? get _effectiveZoneLevel => clampZoneLevel(_zoneLevel, _zoneSelection);

  /// Переключатель Зона|Ряд|Стопка.
  Widget _zoneLevelSwitcher() {
    final avail = availableZoneLevels(_zoneSelection);
    if (avail.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Wrap(spacing: 8, children: ZoneViewLevel.values.map((l) => ChoiceChip(label: Text(kZoneViewLevelLabels[l]!), selected: _effectiveZoneLevel == l, onSelected: avail.contains(l) ? (_) => setState(() { _zoneLevel = l; if (l != ZoneViewLevel.place) _zonePlace = null; }) : null)).toList()),
    );
  }

  /// Клик по подписи стопки: уровень Стопка.
  void _pickZonePlace(ZoneSchemePlace p) {
    final r = _zoneRow;
    if (r == null) return;
    final pick = placePick(p.id, r.id);
    setState(() { _zonePlace = p; _zoneLevel = pick.level; });
  }

  /// Плитка ячейки в паритете с веб-карточкой + выделение.
  Widget _cellTile(CellInfo cell, ThemeData theme) {
    final selected = _cellId == cell.id;
    final checked = _selected.contains(cell.id);
    return SizedBox(
      width: 170,
      child: Card(
        clipBehavior: Clip.antiAlias,
        shape: selected || (_selecting && checked)
            ? RoundedRectangleBorder(
                side: BorderSide(color: theme.colorScheme.primary, width: 2),
                borderRadius: BorderRadius.circular(12),
              )
            : null,
        child: InkWell(
          onTap: () {
            if (_selecting) {
              _toggleSelected(cell);
            } else {
              _openCell(cell);
            }
          },
          onLongPress: () => _startSelecting(cell),
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    if (_selecting) ...[
                      Icon(
                        checked
                            ? Icons.check_circle
                            : Icons.radio_button_unchecked,
                        size: 18,
                        color: checked
                            ? theme.colorScheme.primary
                            : Colors.grey,
                      ),
                      const SizedBox(width: 6),
                    ],
                    Expanded(
                      child: Text(
                        cell.label,
                        style: theme.textTheme.titleMedium,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    chip(_stateLabel(cell), _stateBg(cell), _stateFg(cell)),
                  ],
                ),
                const SizedBox(height: 4),
                Text(_sectionTierLabel(cell), style: theme.textTheme.bodySmall),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 4,
                  runSpacing: 4,
                  children: _orderedCells()
                      .map(
                        (c) => Container(
                          width: 18,
                          height: 18,
                          decoration: BoxDecoration(
                            color: _occupancyColor(c),
                            borderRadius: BorderRadius.circular(4),
                            border: c.id == cell.id
                                ? Border.all(
                                    color: theme.colorScheme.primary,
                                    width: 2,
                                  )
                                : null,
                          ),
                        ),
                      )
                      .toList(),
                ),
                const SizedBox(height: 4),
                Text(
                  'Позиции яруса: слева→направо',
                  style: theme.textTheme.labelSmall,
                ),
                const SizedBox(height: 6),
                if (cell.fullAddress != null)
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          cell.fullAddress!,
                          style: theme.textTheme.bodySmall,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      IconButton(
                        tooltip: 'Скопировать адрес',
                        visualDensity: VisualDensity.compact,
                        iconSize: 16,
                        icon: const Icon(Icons.content_copy),
                        onPressed: () => _copyAddress(cell.fullAddress!),
                      ),
                    ],
                  ),
                const SizedBox(height: 4),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: [
                    chip(
                      cell.cellTypeLabel,
                      Colors.blueGrey.shade50,
                      Colors.blueGrey.shade700,
                    ),
                    if (cell.palletId != null)
                      chip(
                        [
                          '#',
                          cell.palletId.toString(),
                          ' · ',
                          cell.containersCount.toString(),
                          ' тар',
                        ].join(''),
                        Colors.green.shade50,
                        Colors.green.shade700,
                      )
                    else
                      chip(
                        'без поддона',
                        Colors.grey.shade100,
                        Colors.grey.shade600,
                      ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final bottomInset = MediaQuery.of(context).padding.bottom;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Топология'),
        actions: [
          IconButton(
            tooltip: 'Скан QR',
            icon: const Icon(Icons.qr_code_scanner),
            onPressed: () => _scanAndGo(),
          ),
        ],
      ),
      body: _initialLoading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: EdgeInsets.fromLTRB(16, 16, 16, 24 + bottomInset),
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Места хранения',
                        style: theme.textTheme.titleMedium,
                      ),
                    ),
                    TextButton.icon(
                      onPressed: () => _create('room', const []),
                      icon: const Icon(Icons.add),
                      label: const Text('Комната'),
                    ),
                  ],
                ),
                if (_error != null) ...[
                  const SizedBox(height: 8),
                  Text(
                    _error!,
                    style: TextStyle(color: theme.colorScheme.error),
                  ),
                ],
                const SizedBox(height: 8),
                ..._rooms.map(
                  (room) => _node(
                    nodeKey: 'room-${room.id}',
                    label: ['Комната', room.label].join(' · '),
                    depth: 0,
                    selected: _selKind == 'room' && _selId == room.id,
                    onSelect: () {
                      setState(() { _selKind = 'room'; _selId = room.id; });
                      _loadZonesData();
                    },
                    onAdd: () => _create('rack', [room]),
                    children: [
                      ...(_racks[room.id] ?? const []).map(
                        (rack) => _node(
                          nodeKey: 'rack-${rack.id}',
                          label: ['Стеллаж', rack.label].join(' · '),
                          depth: 1,
                          selected: _selKind == 'rack' && _selId == rack.id,
                          onSelect: () {
                            setState(() { _selKind = 'rack'; _selId = rack.id; _schemeRack = rack; _schemeSection = null; _tierId = null; });
                            _loadSchemeRack(rack.id);
                          },
                          onAdd: () => _create('section', [rack]),
                          children: [
                            ...(_sections[rack.id] ?? const []).map(
                              (section) => _node(
                                nodeKey: 'section-${section.id}',
                                label: ['Секция', section.label].join(' · '),
                                depth: 2,
                                selected: _selKind == 'section' && _selId == section.id,
                                onSelect: () {
                                  setState(() { _selKind = 'section'; _selId = section.id; _schemeSection = section; _schemeRack = rack; _tierId = null; _schemeLevel = null; });
                                  _loadSchemeSection(section.id);
                                },
                                onAdd: () => _create('tier', [section]),
                                children: [
                                  ...(_tiers[section.id] ?? const []).map(
                                    (tier) => ListTile(
                                      dense: true,
                                      contentPadding: const EdgeInsets.only(left: 56, right: 4),
                                      selected: _selKind == 'tier' && _selId == tier.id,
                                      title: Text(['Ярус', tier.label].join(' · ')),
                                      trailing: IconButton(tooltip: 'Создать ячейку', visualDensity: VisualDensity.compact, icon: const Icon(Icons.add_circle_outline), onPressed: () => _create('cell', [tier])),
                                      onTap: () {
                                        setState(() { _tierId = tier.id; _selKind = 'tier'; _selId = tier.id; _tierSlice = false; });
                                        _loadCells(tier.id);
                                      },
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                      ..._zoneNodes(room.id),
                      TextButton.icon(onPressed: () => _createZoneEntity('zone', room.id), icon: const Icon(Icons.add), label: const Text('Зона')),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                const Divider(),
                const SizedBox(height: 8),
                if (_selecting)
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          ['Выбрано: ', _selected.length.toString()].join(''),
                          style: theme.textTheme.titleMedium,
                        ),
                      ),
                      TextButton(
                        onPressed: () => _printSelectedQr(),
                        child: const Text('Печать QR'),
                      ),
                      TextButton(
                        onPressed: _stopSelecting,
                        child: const Text('Снять'),
                      ),
                    ],
                  )
                else
                  Text(
                    _selKind == 'tier' ? 'Ячейки яруса' : 'Схема выбранного уровня',
                    style: theme.textTheme.titleMedium,
                  ),
                if ((_selKind == 'row' || _selKind == 'zone') && _zoneScheme != null)
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _zoneLevelSwitcher(),
                        ZoneSchemeView(scheme: _zoneScheme!, row: _effectiveZoneLevel == ZoneViewLevel.zone ? null : _zoneRow, place: _effectiveZoneLevel == ZoneViewLevel.place ? _zonePlace : null, onPickRow: _pickZoneRow, onLevelTap: _zoneLevelInfo, onAddPlace: (r) => _createZoneEntity('floor-place', r.id), onPickPlace: _pickZonePlace, currentRowId: _zoneRow?.id, currentPlaceId: _zonePlace?.id),
                      ],
                    ),
                  )
                else if (_selKind == 'section' || _selKind == 'rack' || _selKind == 'tier')
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _levelSwitcher(),
                      SingleChildScrollView(scrollDirection: Axis.horizontal, child: _schemeByLevel()),
                      if (_effectiveLevel == RackSchemeLevel.tier)
                        if (_cellsLoading)
                          const Padding(padding: EdgeInsets.only(top: 12), child: LinearProgressIndicator())
                        else if (_cells.isEmpty)
                          Padding(padding: const EdgeInsets.only(top: 8), child: Text('В этом ярусе пока нет ячеек. Создайте кнопкой «+» у яруса.', style: theme.textTheme.bodySmall))
                        else
                          Padding(padding: const EdgeInsets.only(top: 8), child: Wrap(spacing: 8, runSpacing: 8, children: _cells.map((c) => _cellTile(c, theme)).toList())),
                    ],
                  )
                else
                  Padding(padding: const EdgeInsets.only(top: 8), child: Text('Выберите уровень дерева: стеллаж, секция, ярус, зона или ряд.', style: theme.textTheme.bodySmall)),
              ],
            ),
    );
  }
}
