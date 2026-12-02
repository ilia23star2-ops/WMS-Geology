/// Экран напольных зон (zones-mobile заход 3): визуальные схемы рядов/стопок.
import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../models/zone.dart";
import "../providers/auth_provider.dart";
import "../services/zone_service.dart";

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

  @override
  void initState() {
    super.initState();
    _svc = ZoneService(api: context.read<AuthProvider>().service.apiClient);
    _loadZones();
  }

  Future<void> _loadZones() async {
    setState(() { _loading = true; _error = null; });
    try {
      final z = await _svc.fetchZones();
      if (mounted) setState(() { _zones = z; _loading = false; });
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

  void _info(String title, List<String> lines) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: lines.map((t) => Text(t)).toList()),
        actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text("Закрыть"))],
      ),
    );
  }

  Widget _placeSquare(ZoneSchemeRow row, ZoneSchemePlace p) {
    return GestureDetector(
      onTap: () => setState(() => _row = row),
      child: Container(
        width: 26, height: 26,
        margin: const EdgeInsets.only(right: 6, bottom: 6),
        decoration: BoxDecoration(color: p.count > 0 ? const Color(0xFF2EB84C) : const Color(0xFFBDBDBD), borderRadius: BorderRadius.circular(4)),
        alignment: Alignment.center,
        child: Text(p.count > 0 ? p.count.toString() : "", style: const TextStyle(color: Colors.white, fontSize: 12)),
      ),
    );
  }

  Widget _grid(ZoneSchemeRow row) {
    var maxLevel = 0;
    for (final p in row.places) { for (final l in p.levels) { if (l.level > maxLevel) maxLevel = l.level; } }
    final lines = <Widget>[];
    for (var level = maxLevel; level >= 1; level--) {
      final cells = <Widget>[];
      var count = 0;
      for (final p in row.places) {
        ZoneSchemeLevel? l;
        for (final x in p.levels) { if (x.level == level) l = x; }
        if (l != null) count++;
        final isNext = l == null && level == p.count + 1;
        final lv = l;
        cells.add(GestureDetector(
          onTap: () {
            if (lv != null) {
              _info("Стопка " + p.code.toString() + " · ярус " + level.toString(), ["Тара #" + lv.containerId.toString(), "Номер: " + (lv.number ?? "—"), "Н/З: " + (lv.nz ?? "—"), "ТИ: " + (lv.research ?? "—")]);
            } else if (isNext) {
              _info("Стопка " + p.code.toString() + " · ярус " + level.toString(), ["Постановка тары — следующий заход zones-mobile."]);
            }
          },
          child: Container(
            width: 132, height: 34,
            margin: const EdgeInsets.only(right: 6),
            decoration: BoxDecoration(color: l != null ? const Color(0xFF2EB84C) : (isNext ? const Color(0xFFE3F2FD) : const Color(0xFFBDBDBD)), borderRadius: BorderRadius.circular(4)),
            alignment: Alignment.center,
            child: Text(l != null ? ((l.nz ?? "Без Н/З") + " · " + (l.research ?? "Без ТИ") + " · " + (l.number ?? "")) : (isNext ? "+" : ""), style: TextStyle(fontSize: 11, color: l != null ? Colors.white : Colors.black54), overflow: TextOverflow.ellipsis),
          ),
        ));
      }
      lines.add(Padding(padding: const EdgeInsets.only(bottom: 6), child: Row(children: [SizedBox(width: 64, child: Text("Ярус " + level.toString() + " · " + count.toString(), style: const TextStyle(fontSize: 12, color: Colors.black54))), ...cells])));
    }
    lines.add(Row(children: [const SizedBox(width: 64), ...row.places.map((p) => SizedBox(width: 138, child: Text("Стопка " + p.code.toString(), textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, color: Colors.black54))))]));
    return SingleChildScrollView(scrollDirection: Axis.horizontal, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: lines));
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final total = (_scheme?.rows ?? []).fold<int>(0, (s, r) => s + r.places.fold<int>(0, (ss, p) => ss + p.count));
    return Scaffold(
      appBar: AppBar(
        title: Text(_row != null ? ("Ряд " + _row!.code) : (_zone == null ? "Зоны пола" : "Зона " + _zone!.code)),
        actions: [
          IconButton(onPressed: _zone == null ? _loadZones : () => _openZone(_zone!), icon: const Icon(Icons.refresh)),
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
                  ? ListView(children: _zones.map((z) => ListTile(leading: const Icon(Icons.grid_on_outlined), title: Text(z.code + (z.name.isNotEmpty ? " · " + z.name : "")), onTap: () => _openZone(z))).toList())
                  : _row != null
                      ? Padding(padding: const EdgeInsets.all(12), child: _grid(_row!))
                      : ListView(padding: const EdgeInsets.all(12), children: [
                          Text("Тары в зоне: " + total.toString(), style: theme.textTheme.bodySmall),
                          const SizedBox(height: 8),
                          ...(_scheme?.rows ?? []).map((r) => Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text("Ряд " + r.code, style: theme.textTheme.titleSmall),
                              const SizedBox(height: 4),
                              Wrap(children: r.places.map((p) => _placeSquare(r, p)).toList()),
                            ]),
                          )),
                        ]),
    );
  }
}
