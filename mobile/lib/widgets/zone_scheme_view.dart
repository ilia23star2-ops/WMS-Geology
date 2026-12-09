/// Визуальные схемы напольных зон (zones-mobile): квадраты мест и сетка стопки.
library;

import "package:flutter/material.dart";

import "../models/zone.dart";

/// Следующий свободный номер стопки в ряду (паритет веб «+ стопка»).
String? nextPlaceCode(ZoneScheme? scheme, int rowId) {
  if (scheme == null) return null;
  ZoneSchemeRow? row;
  for (final r in scheme.rows) {
    if (r.id == rowId) row = r;
  }
  if (row == null) return null;
  var maxCode = 0;
  for (final p in row.places) {
    if (p.code > maxCode) maxCode = p.code;
  }
  return (maxCode + 1).toString();
}

/// Верхний ярус сетки ряда: на один выше максимума занятых (паритет веб «+» над стопкой).
int schemeTopLevel(ZoneSchemeRow row) {
  var maxLevel = 0;
  for (final p in row.places) {
    for (final l in p.levels) {
      if (l.level > maxLevel) maxLevel = l.level;
    }
  }
  return maxLevel + 1;
}

class ZoneSchemeView extends StatelessWidget {
  const ZoneSchemeView({super.key, required this.scheme, this.row, this.place, required this.onPickRow, required this.onLevelTap, this.onAddPlace, this.onPickPlace, this.currentRowId, this.currentPlaceId});
  final ZoneScheme scheme;
  final ZoneSchemeRow? row;
  final void Function(ZoneSchemeRow row) onPickRow;
  final void Function(ZoneSchemePlace place, ZoneSchemeLevel? level) onLevelTap;
  final void Function(ZoneSchemeRow row)? onAddPlace;
  final ZoneSchemePlace? place;
  final void Function(ZoneSchemePlace place)? onPickPlace;
  final int? currentRowId;
  final int? currentPlaceId;

  @override
  Widget build(BuildContext context) {
    final r = row;
    if (r != null) {
      final single = place;
      if (single != null) {
        return _grid(ZoneSchemeRow(id: r.id, code: r.code, orientation: r.orientation, places: [single]));
      }
      return _grid(r);
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      for (final rr in scheme.rows)
        Padding(padding: const EdgeInsets.only(bottom: 12), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          GestureDetector(onTap: () => onPickRow(rr), child: Text("Ряд ${rr.code}", style: Theme.of(context).textTheme.titleSmall?.copyWith(color: rr.id == currentRowId ? const Color(0xFF1976D2) : null, fontWeight: rr.id == currentRowId ? FontWeight.w700 : null))),
          const SizedBox(height: 4),
          Wrap(children: [for (final p in rr.places) _square(rr, p), if (onAddPlace != null) _plusSquare(rr)]),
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

  Widget _plusSquare(ZoneSchemeRow r) {
    final add = onAddPlace;
    return GestureDetector(
      onTap: add == null ? null : () => add(r),
      child: Container(
        width: 26, height: 26,
        margin: const EdgeInsets.only(right: 6, bottom: 6),
        decoration: BoxDecoration(color: const Color(0xFFE3F2FD), borderRadius: BorderRadius.circular(4)),
        alignment: Alignment.center,
        child: const Text("+", style: TextStyle(fontSize: 12, color: Colors.black54)),
      ),
    );
  }

  Widget _grid(ZoneSchemeRow r) {
    final lines = <Widget>[];
    for (var level = schemeTopLevel(r); level >= 1; level--) {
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
      final add = onAddPlace;
      if (add != null) {
        cells.add(GestureDetector(
          onTap: level == 1 ? () => add(r) : null,
          child: Container(
            width: 132, height: 34,
            margin: const EdgeInsets.only(right: 6),
            decoration: BoxDecoration(color: level == 1 ? const Color(0xFFE3F2FD) : const Color(0xFFBDBDBD), borderRadius: BorderRadius.circular(4)),
            alignment: Alignment.center,
            child: Text(level == 1 ? "+" : "", style: const TextStyle(fontSize: 11, color: Colors.black54)),
          ),
        ));
      }
      lines.add(Padding(padding: const EdgeInsets.only(bottom: 6), child: Row(children: [SizedBox(width: 64, child: Text("Ярус $level · $count", style: const TextStyle(fontSize: 12, color: Colors.black54))), ...cells])));
    }
    lines.add(Row(children: [const SizedBox(width: 64), for (final p in r.places) SizedBox(width: 138, child: GestureDetector(onTap: onPickPlace == null ? null : () => onPickPlace!(p), child: Text("Стопка ${p.code}", textAlign: TextAlign.center, style: TextStyle(fontSize: 11, color: p.id == currentPlaceId ? const Color(0xFF1976D2) : Colors.black54, fontWeight: p.id == currentPlaceId ? FontWeight.w700 : null))))]));
    return ConstrainedBox(constraints: const BoxConstraints(maxHeight: 360), child: SingleChildScrollView(child: SingleChildScrollView(scrollDirection: Axis.horizontal, child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: lines))));
  }
}
