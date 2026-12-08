/// Путь к ярусу в дереве топологии (mobile-registry-p1: якорь ячейки).
library;

/// Родители яруса по картам детей: комната/стеллаж/секция.
/// null — ярус не найден либо путь обрван (нет стеллажа или комнаты).
({int room, int rack, int section})? topologyAnchorPath({
  required int tierId,
  required Map<int, List<int>> racksByRoom,
  required Map<int, List<int>> sectionsByRack,
  required Map<int, List<int>> tiersBySection,
}) {
  for (final sectionEntry in tiersBySection.entries) {
    if (!sectionEntry.value.contains(tierId)) continue;
    final sectionId = sectionEntry.key;
    for (final rackEntry in sectionsByRack.entries) {
      if (!rackEntry.value.contains(sectionId)) continue;
      final rackId = rackEntry.key;
      for (final roomEntry in racksByRoom.entries) {
        if (roomEntry.value.contains(rackId)) {
          return (room: roomEntry.key, rack: rackId, section: sectionId);
        }
      }
    }
  }
  return null;
}
