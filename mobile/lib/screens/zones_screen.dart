/// Экран напольных зон (zones-mobile заход 2): зоны → ряды → стопки → ярусы.
import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../models/zone.dart";
import "../providers/auth_provider.dart";
import "../services/zone_service.dart";

class ZonesScreen extends StatefulWidget {
  const ZonesScreen({super.key});
  @override
  State<ZonesScreen> createState() => _ZonesScreenState();
}

class _ZonesScreenState extends State<ZonesScreen> {
  late final ZoneService _svc;
  List<Zone> _zones = const [];
  Zone? _zone;
  ZoneScheme? _scheme;
  bool _loading = true;
  String? _error;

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
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  Future<void> _openZone(Zone z) async {
    setState(() { _zone = z; _scheme = null; _loading = true; _error = null; });
    try {
      final s = await _svc.fetchZoneScheme(z.id);
      if (mounted) setState(() { _scheme = s; _loading = false; });
    } catch (e) {
      if (mounted) setState(() { _error = e.toString(); _loading = false; });
    }
  }

  void _showLevel(ZoneSchemePlace p, ZoneSchemeLevel l) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text("Стопка " + p.code.toString() + " · ярус " + l.level.toString()),
        content: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text("Тара #" + l.containerId.toString()),
          Text("Номер: " + (l.number ?? "—")),
          Text("Н/З: " + (l.nz ?? "—")),
          Text("ТИ: " + (l.research ?? "—")),
        ]),
        actions: [TextButton(onPressed: () => Navigator.pop(ctx), child: const Text("Закрыть"))],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(_zone == null ? "Зоны пола" : "Зона " + _zone!.code), actions: [
        IconButton(onPressed: _zone == null ? _loadZones : () => _openZone(_zone!), icon: const Icon(Icons.refresh)),
        if (_zone != null) IconButton(onPressed: () => setState(() { _zone = null; _scheme = null; }), icon: const Icon(Icons.arrow_back)),
      ]),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!, style: TextStyle(color: theme.colorScheme.error)))
              : _zone == null
                  ? ListView(children: _zones.map((z) => ListTile(
                      leading: const Icon(Icons.grid_on_outlined),
                      title: Text(z.code + (z.name.isNotEmpty ? " · " + z.name : "")),
                      onTap: () => _openZone(z),
                    )).toList())
                  : ListView(children: (_scheme?.rows ?? []).map((r) => ExpansionTile(
                      title: Text("Ряд " + r.code),
                      children: r.places.map((p) => ListTile(
                        title: Text("Стопка " + p.code.toString() + " · " + p.count.toString() + " тар"),
                        subtitle: Column(children: p.levels.map((l) => ListTile(
                          dense: true,
                          title: Text("Ярус " + l.level.toString() + " · " + (l.number ?? l.containerId.toString())),
                          subtitle: Text((l.nz ?? "—") + " " + (l.research ?? "—")),
                          onTap: () => _showLevel(p, l),
                        )).toList()),
                      )).toList(),
                    )).toList()),
    );
  }
}
