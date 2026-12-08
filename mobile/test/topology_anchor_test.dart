import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/utils/topology_anchor.dart';

void main() {
  const racks = {
    1: [2],
    10: [20],
  };
  const sections = {
    2: [3],
    20: [30],
  };
  const tiers = {
    3: [4, 5],
    30: [40],
  };

  test('путь: известный ярус даёт комнату/стеллаж/секцию', () {
    final path = topologyAnchorPath(
      tierId: 5,
      racksByRoom: racks,
      sectionsByRack: sections,
      tiersBySection: tiers,
    );
    expect(path, (room: 1, rack: 2, section: 3));
  });

  test('путь: неизвестный ярус даёт null', () {
    final path = topologyAnchorPath(
      tierId: 99,
      racksByRoom: racks,
      sectionsByRack: sections,
      tiersBySection: tiers,
    );
    expect(path, isNull);
  });

  test('путь: секция без стеллажа даёт null', () {
    final path = topologyAnchorPath(
      tierId: 5,
      racksByRoom: racks,
      sectionsByRack: const {},
      tiersBySection: tiers,
    );
    expect(path, isNull);
  });

  test('путь: несколько комнат — выбирается верная', () {
    final path = topologyAnchorPath(
      tierId: 40,
      racksByRoom: racks,
      sectionsByRack: sections,
      tiersBySection: tiers,
    );
    expect(path, (room: 10, rack: 20, section: 30));
  });
}
