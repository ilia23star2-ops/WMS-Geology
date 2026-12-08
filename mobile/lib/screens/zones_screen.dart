/// Экран напольных зон (zones-mobile): просмотр схем через ZoneSchemeView.
library;

import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../models/zone.dart";
import "../providers/auth_provider.dart";
import "../services/zone_service.dart";
import "../models/catalog.dart";
import "../services/catalog_service.dart";
import "../widgets/zone_entity_dialog.dart";
import "../screens/container_detail_screen.dart";
import "../services/container_service.dart";
import "../widgets/place_card_sheet.dart";
import "../widgets/place_container_dialog.dart";
import "../widgets/zone_scheme_view.dart";

class ZonesScreen extends StatefulWidget {
  const ZonesScreen({super.key, this.initialZoneId, this.initialRowId});
  final int? initialZoneId;
  final int? initialRowId;
  @override
  State<ZonesScreen> createState() => _ZonesScreenState();
}

class _ZonesScreenState extends State<ZonesScreen> {
  late final ZoneService _svc;
  List<Zone> _zones = const [];
  Zone? _zone;
  ZoneScheme? _scheme;
  ZoneSchemeRow? _row;
  bool _loading = true;
  String? _error;
  bool _autoDone = false;
  List<NamedCatalog> _rooms = const [];

  @override
  void initState() {
    super.initState();
    _svc = ZoneService(api: context.read<AuthProvider>().service.apiClient);
    _loadZones();
  }

  Future<void> _loadZones() async {
    setState(() { _loading = true; _error = null; });
    try {
      final catalog = context.read<CatalogService>();
      final z = await _svc.fetchZones();
      final rooms = await catalog.fetchRooms();
      if (mounted) setState(() { _zones = z; _rooms = rooms; _loading = false; });
      if (!_autoDone && widget.initialZoneId != null) {
        _autoDone = true;
        final m = _zones.where((x) => x.id == widget.initialZoneId);
        if (m.isNotEmpty) await _openZone(m.first, initialRowId: widget.initialRowId);
      }
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  Future<void> _openZone(Zone z, {int? initialRowId}) async {
    setState(() { _zone = z; _scheme = null; _row = null; _loading = true; _error = null; });
    try {
      final s = await _svc.fetchZoneScheme(z.id);
      if (mounted) setState(() { _scheme = s; _loading = false; });
      if (initialRowId != null) {
        final m = s.rows.where((r) => r.id == initialRowId);
        if (m.isNotEmpty && mounted) setState(() => _row = m.first);
      }
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  Future<void> _createEntity(String kind, int parentId) async {
    final msg = await showDialog<String>(context: context, builder: (_) => ZoneEntityDialog(kind: kind, parentId: parentId, initialCode: kind == "floor-place" ? nextPlaceCode(_scheme, parentId) : null));
    if (!mounted || msg == null) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    await _loadZones();
    if (_zone != null) await _openZone(_zone!);
  }

  Future<void> _pickRoomAndCreateZone() async {
    if (_rooms.isEmpty) return;
    final roomId = await showDialog<int>(
      context: context,
      builder: (ctx) {
        int sel = _rooms.first.id;
        return StatefulBuilder(builder: (ctx2, setSt) => AlertDialog(
          title: const Text("Комната для зоны"),
          content: DropdownButtonFormField<int>(initialValue: sel, items: _rooms.map((r) => DropdownMenuItem(value: r.id, child: Text(r.label))).toList(), onChanged: (v) => setSt(() => sel = v ?? sel)),
          actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text("Отмена")), FilledButton(onPressed: () => Navigator.pop(ctx, sel), child: const Text("Далее"))],
        ));
      },
    );
    if (roomId == null) return;
    await _createEntity("zone", roomId);
  }


  ContainerService get _containers => context.read<ContainerService>();

  Future<void> _refreshScheme() async {
    final z = _zone;
    final rowId = _row?.id;
    if (z == null) return;
    await _openZone(z, initialRowId: rowId);
  }

  Future<void> _openContainerCard(int id) async {
    final c = await _containers.fetchById(id);
    if (!mounted) return;
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => ContainerDetailScreen(container: c)));
    await _refreshScheme();
  }

  Future<void> _moveContainerCard(int id) async {
    await showDialog<void>(context: context, builder: (_) => PlaceContainerDialog(containerId: id));
    await _refreshScheme();
  }

  Future<void> _removeContainerCard(int id, String label, int placeCode) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text("Убрать с места"),
        content: Text("Убрать тару $label со стопки $placeCode? Она вернётся в статус «Ожидает размещения»."),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("Отмена")),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text("Убрать")),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    try {
      await _containers.update(id, placeRemovePayload());
      await _refreshScheme();
    } catch (_) {
      if (mounted) setState(() => _error = "Не удалось убрать тару с места.");
    }
  }

  Future<void> _levelTap(ZoneSchemePlace p, ZoneSchemeLevel? l) async {
    final room = _rooms.where((r) => r.id == (_zone?.room ?? -1));
    final address = [room.isNotEmpty ? room.first.label : "", _zone?.code ?? "", _row?.code ?? "", p.code.toString()].where((x) => x.isNotEmpty).join(" / ");
    await showDialog<void>(
      context: context,
      builder: (ctx) => PlaceCardSheet(
        address: address,
        place: p,
        onOpen: (id) { Navigator.pop(ctx); _openContainerCard(id); },
        onMove: (id) { Navigator.pop(ctx); _moveContainerCard(id); },
        onRemove: (id, label) { Navigator.pop(ctx); _removeContainerCard(id, label, p.code); },
        onEditPlace: () { Navigator.pop(ctx); _editPlace(p); },
        onDeletePlace: () { Navigator.pop(ctx); _deletePlace(p); },
      ),
    );
  }

  Future<void> _editZone(Zone z) async {
    final msg = await showDialog<String>(context: context, builder: (_) => ZoneEntityDialog(kind: "zone", parentId: z.room, entityId: z.id, initialCode: z.code, initialName: z.name, initialDescription: z.description));
    if (!mounted || msg == null) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    await _loadZones();
    if (_zone != null) await _openZone(_zone!);
  }

  Future<void> _deleteZone(Zone z) async {
    final ok = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(title: const Text("Удалить зону"), content: Text("Удалить зону «${z.code}»? Действие необратимо."), actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("Отмена")), FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text("Удалить"))]));
    if (ok != true || !mounted) return;
    try {
      await _svc.deleteZoneEntity("zone", z.id);
      if (!mounted) return;
      setState(() { if (_zone?.id == z.id) { _zone = null; _scheme = null; _row = null; } });
      await _loadZones();
    } catch (_) {
      if (mounted) setState(() => _error = "Не удалось удалить зону.");
    }
  }

  Future<void> _editRow(ZoneSchemeRow r) async {
    final msg = await showDialog<String>(context: context, builder: (_) => ZoneEntityDialog(kind: "zone-row", parentId: _zone!.id, entityId: r.id, initialCode: r.code, initialOrientation: r.orientation, initialDescription: r.description));
    if (!mounted || msg == null) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    await _refreshScheme();
  }

  Future<void> _deleteRow(ZoneSchemeRow r) async {
    final ok = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(title: const Text("Удалить ряд"), content: Text("Удалить ряд «${r.code}»? Действие необратимо."), actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("Отмена")), FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text("Удалить"))]));
    if (ok != true || !mounted) return;
    try {
      await _svc.deleteZoneEntity("zone-row", r.id);
      if (!mounted) return;
      setState(() => _row = null);
      await _refreshScheme();
    } catch (_) {
      if (mounted) setState(() => _error = "Не удалось удалить ряд.");
    }
  }

  Future<void> _editPlace(ZoneSchemePlace p) async {
    final msg = await showDialog<String>(context: context, builder: (_) => ZoneEntityDialog(kind: "floor-place", parentId: _row?.id ?? 0, entityId: p.id, initialCode: p.code.toString(), initialDescription: p.description));
    if (!mounted || msg == null) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
    await _refreshScheme();
  }

  Future<void> _deletePlace(ZoneSchemePlace p) async {
    final ok = await showDialog<bool>(context: context, builder: (ctx) => AlertDialog(title: const Text("Удалить стопку"), content: Text("Удалить стопку «${p.code}»? Действие необратимо."), actions: [TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("Отмена")), FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text("Удалить"))]));
    if (ok != true || !mounted) return;
    try {
      await _svc.deleteZoneEntity("floor-place", p.id);
      await _refreshScheme();
    } catch (_) {
      if (mounted) setState(() => _error = "Не удалось удалить стопку.");
    }
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(
        title: Text(_row != null ? "Ряд ${_row!.code}" : (_zone == null ? "Зоны пола" : "Зона ${_zone!.code}")),
        actions: [
          IconButton(onPressed: _zone == null ? _loadZones : () => _openZone(_zone!), icon: const Icon(Icons.refresh)),
          IconButton(tooltip: _zone == null ? "Создать зону" : (_row == null ? "Создать ряд" : "Создать стопку"), onPressed: _zone == null ? _pickRoomAndCreateZone : (_row == null ? () => _createEntity("zone-row", _zone!.id) : () => _createEntity("floor-place", _row!.id)), icon: const Icon(Icons.add_circle_outline)),
          if (_zone != null && _row == null) ...[
            IconButton(tooltip: "Правка зоны", icon: const Icon(Icons.edit_outlined), onPressed: () => _editZone(_zone!)),
            IconButton(tooltip: "Удалить зону", icon: const Icon(Icons.delete_outline), onPressed: () => _deleteZone(_zone!)),
          ],
          if (_row != null) ...[
            IconButton(tooltip: "Правка ряда", icon: const Icon(Icons.edit_outlined), onPressed: () => _editRow(_row!)),
            IconButton(tooltip: "Удалить ряд", icon: const Icon(Icons.delete_outline), onPressed: () => _deleteRow(_row!)),
          ],
          if (_row != null)
            IconButton(onPressed: () => setState(() => _row = null), icon: const Icon(Icons.arrow_back))
          else if (_zone != null)
            IconButton(onPressed: () => setState(() { _zone = null; _scheme = null; }), icon: const Icon(Icons.arrow_back)),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: TextStyle(color: theme.colorScheme.error)))
              : _zone == null
                  ? ListView(children: _zones.map((z) => ListTile(leading: const Icon(Icons.grid_on_outlined), title: Text("${z.code}${z.name.isNotEmpty ? " · ${z.name}" : ""}"), onTap: () => _openZone(z), trailing: Row(mainAxisSize: MainAxisSize.min, children: [IconButton(tooltip: "Правка", icon: const Icon(Icons.edit_outlined), onPressed: () => _editZone(z)), IconButton(tooltip: "Удалить", icon: const Icon(Icons.delete_outline), onPressed: () => _deleteZone(z))]))).toList())
                  : Padding(padding: const EdgeInsets.all(12), child: ZoneSchemeView(scheme: _scheme!, row: _row, onPickRow: (r) => setState(() => _row = r), onLevelTap: _levelTap, onAddPlace: (r) => _createEntity("floor-place", r.id))),
    );
  }
}
