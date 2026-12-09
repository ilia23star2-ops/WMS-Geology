import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/utils/scheme_rows.dart';
import 'package:wms_geology_mobile/widgets/topology_scheme.dart';

/// Схема с одной секцией и одним ярусом без ячеек: проверяем только подписи.
Widget _host({
  void Function(int)? onPickSection,
  void Function(int)? onPickTier,
}) {
  return MaterialApp(
    home: Scaffold(
      body: TopologyScheme(
        groups: const [
          SchemeGroup(
            label: 'Секция · 3',
            sectionId: 3,
            rows: [SchemeRow(tierId: 7, label: 'B', cells: [])],
          ),
        ],
        currentCellId: null,
        onPickCell: (_) {},
        currentSectionId: 3,
        currentTierId: 7,
        onPickSection: onPickSection,
        onPickTier: onPickTier,
      ),
    ),
  );
}

void main() {
  testWidgets('тап по подписи секции передаёт её id', (tester) async {
    int? picked;
    await tester.pumpWidget(_host(onPickSection: (id) => picked = id));
    await tester.tap(find.text('Секция · 3'));
    expect(picked, 3);
  });

  testWidgets('тап по метке яруса передаёт его id', (tester) async {
    int? picked;
    await tester.pumpWidget(_host(onPickTier: (id) => picked = id));
    await tester.tap(find.text('B'));
    expect(picked, 7);
  });
}
