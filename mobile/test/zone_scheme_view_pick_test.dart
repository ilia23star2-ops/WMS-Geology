import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/models/zone.dart';
import 'package:wms_geology_mobile/widgets/zone_scheme_view.dart';

/// Схема с одним рядом и двумя стопками.
const ZoneScheme _scheme = ZoneScheme(
  id: 1,
  code: 'Z',
  rows: [
    ZoneSchemeRow(
      id: 11,
      code: '1',
      orientation: 'horizontal',
      places: [
        ZoneSchemePlace(id: 21, code: 1, count: 0, levels: []),
        ZoneSchemePlace(id: 22, code: 2, count: 0, levels: []),
      ],
    ),
  ],
);

void main() {
  testWidgets('тап по заголовку ряда передаёт ряд', (tester) async {
    ZoneSchemeRow? picked;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ZoneSchemeView(
            scheme: _scheme,
            onPickRow: (r) => picked = r,
            onLevelTap: (_, __) {},
          ),
        ),
      ),
    );
    await tester.tap(find.text('Ряд 1'));
    expect(picked?.id, 11);
  });

  testWidgets('тап по подписи стопки передаёт стопку', (tester) async {
    ZoneSchemePlace? picked;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ZoneSchemeView(
            scheme: _scheme,
            row: _scheme.rows.first,
            onPickRow: (_) {},
            onLevelTap: (_, __) {},
            onPickPlace: (p) => picked = p,
          ),
        ),
      ),
    );
    await tester.tap(find.text('Стопка 2'));
    expect(picked?.id, 22);
  });
}
