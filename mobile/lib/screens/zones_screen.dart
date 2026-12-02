/// Экран напольных зон (zones-mobile): просмотр схем через ZoneSchemeView.
library;

import "package:flutter/material.dart";
import "package:provider/provider.dart";

import "../models/zone.dart";
import "../providers/auth_provider.dart";
import "../services/zone_service.dart";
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

  void _levelTap(ZoneSchemePlace p, ZoneSchemeLevel? l) {
    if (l != null) {
      _info("Стопка ${p.code} · ярус ${l.level}", ["Тара #${l.containerId}", "Номер: ${l.number ?? "—"}", "Н/З: ${l.nz ?? "—"}", "ТИ: ${l.research ?? "—"}"]);
    } else {
      _info("Стопка ${p.code}", ["Постановка тары — следующий заход zones-mobile."]);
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
                  ? ListView(children: _zones.map((z) => ListTile(leading: const Icon(Icons.grid_on_outlined), title: Text("${z.code}${z.name.isNotEmpty ? " · ${z.name}" : ""}"), onTap: () => _openZone(z))).toList())
                  : Padding(padding: const EdgeInsets.all(12), child: ZoneSchemeView(scheme: _scheme!, row: _row, onPickRow: (r) => setState(() => _row = r), onLevelTap: _levelTap)),
    );
  }
}
