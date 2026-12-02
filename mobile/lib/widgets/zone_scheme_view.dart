/// Визуальные схемы напольных зон (zones-mobile): квадраты мест и сетка стопки.
library;

import "package:flutter/material.dart";

import "../models/zone.dart";

class ZoneSchemeView extends StatelessWidget {
  const ZoneSchemeView({super.key, required this.scheme, this.row, required this.onPickRow, required this.onLevelTap});
  final ZoneScheme scheme;
  final ZoneSchemeRow? row;
  final void Function(ZoneSchemeRow row) onPickRow;
  final void Function(ZoneSchemePlace place, ZoneSchemeLevel? level) onLevelTap;

  @override
  Widget build(BuildContext context) {
    final r = row;
    if (r != null) return _grid(r);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      for (final rr in scheme.rows)
        Padding(padding: const EdgeInsets.only(bottom: 12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text("Ряд ${rr.code}", style: Theme.of(context).textTheme.titleSmall),
          const SizedBox(height: 4),
          Wrap(children: [for (final p in rr.places) _square(rr, p)]),
        ])),
    ]);
  }

  Widget _square(ZoneSchemeRow r, ZoneSchemePlace p) {
    return GestureDetector(
      onTap: () => onPickRow(r),
      child: Container(
        width: 26, height: 26,
        margin: const EdgeInsets.only(right: 6, bottom: 6),
        decoration: BoxDecoration(color: p.count > 0 ? const Color(0xFF2EB84C) : const Color(0xFFBDBDBD), borderRadius: BorderRadius.circular(4)),
        alignment: Alignment.center,
        child: Text(p.count > 0 ? p.count.toString() : "", style: const TextStyle(color: Colors.white, fontSize: 12)),
      ),
    );
  }

  Widget _grid(ZoneSchemeRow r) {
    var maxLevel = 0;
    for (final p in r.places) { for (final l in p.levels) { if (l.level > maxLevel) maxLevel = l.level; } }
    final lines = <Widget>[];
    for (var level = maxLevel; level >= 1; level--) {
      final cells = <Widget>[];
      var count = 0;
      for (final p in r.places) {
        ZoneSchemeLevel? l;
        for (final x in p.levels) { if (x.level == level) l = x; }
        if (l != null) count++;
        final isNext = l == null && level == p.count + 1;
        final lv = l;
        cells.add(GestureDetector(
          onTap: () => onLevelTap(p, lv),
          child: Container(
            width: 132, height: 34,
            margin: const EdgeInsets.only(right: 6),
            decoration: BoxDecoration(color: l != null ? const Color(0xFF2EB84C) : (isNext ? const Color(0xFFE3F2FD) : const Color(0xFFBDBDBD)), borderRadius: BorderRadius.circular(4)),
            alignment: Alignment.center,
            child: Text(l != null ? "${l.nz ?? "Без Н/З"} · ${l.research ?? "Без ТИ"} · ${l.number ?? ""}" : (isNext ? "+" : ""), style: TextStyle(fontSize: 11, color: l != null ? Colors.white : Colors.black54), overflow: TextOverflow.ellipsis),
          ),
        ));
      }
      lines.add(Padding(padding: const EdgeInsets.only(bottom: 6), child: Row(children: [SizedBox(width: 64, child: Text("Ярус $level · $count", style: const TextStyle(fontSize: 12, color: Colors.black54))), ...cells])));
    }
    lines.add(Row(children: [const SizedBox(width: 64), for (final p in r.places) SizedBox(width: 138, child: Text("Стопка ${p.code}", textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, color: Colors.black54)))]));
    return SingleChildScrollView(scrollDirection: Axis.horizontal, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: lines));
  }
}
