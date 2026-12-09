import 'package:flutter_test/flutter_test.dart';
import 'package:wms_geology_mobile/utils/scheme_level.dart';

/// Быстрый конструктор выбора.
RackSelection _sel({int? rackId, int? sectionId, int? tierId}) =>
    RackSelection(rackId: rackId, sectionId: sectionId, tierId: tierId);

void main() {
  group('defaultRackLevel', () {
    test('ничего не выбрано — null', () {
      expect(defaultRackLevel(_sel()), isNull);
    });
    test('выбран только стеллаж — стеллаж', () {
      expect(defaultRackLevel(_sel(rackId: 1)), RackSchemeLevel.rack);
    });
    test('выбрана секция — секция', () {
      expect(
        defaultRackLevel(_sel(rackId: 1, sectionId: 2)),
        RackSchemeLevel.section,
      );
    });
    test('выбран ярус — ярус как самый глубокий', () {
      expect(
        defaultRackLevel(_sel(rackId: 1, sectionId: 2, tierId: 3)),
        RackSchemeLevel.tier,
      );
    });
  });

  group('availableRackLevels', () {
    test('только стеллаж — один уровень', () {
      expect(availableRackLevels(_sel(rackId: 1)), [RackSchemeLevel.rack]);
    });
    test('стеллаж и секция — два уровня от мелкого к глубокому', () {
      expect(availableRackLevels(_sel(rackId: 1, sectionId: 2)), [
        RackSchemeLevel.rack,
        RackSchemeLevel.section,
      ]);
    });
    test('выбрано всё — три уровня', () {
      expect(availableRackLevels(_sel(rackId: 1, sectionId: 2, tierId: 3)), [
        RackSchemeLevel.rack,
        RackSchemeLevel.section,
        RackSchemeLevel.tier,
      ]);
    });
  });

  group('clampRackLevel', () {
    test('запрос null — уровень по умолчанию', () {
      expect(
        clampRackLevel(null, _sel(rackId: 1, sectionId: 2)),
        RackSchemeLevel.section,
      );
    });
    test('запрошен ярус, но выбран только стеллаж — прижатие к стеллажу', () {
      expect(
        clampRackLevel(RackSchemeLevel.tier, _sel(rackId: 1)),
        RackSchemeLevel.rack,
      );
    });
    test('запрошен стеллаж при выбранном ярусе — стеллаж, без повышения', () {
      expect(
        clampRackLevel(
          RackSchemeLevel.rack,
          _sel(rackId: 1, sectionId: 2, tierId: 3),
        ),
        RackSchemeLevel.rack,
      );
    });
    test('ничего не выбрано — null при любом запросе', () {
      expect(clampRackLevel(RackSchemeLevel.section, _sel()), isNull);
    });
  });

  group('срез и пересечение', () {
    const tiers = [
      TierRef(id: 1, section: 10, code: 'A'),
      TierRef(id: 2, section: 10, code: 'B'),
      TierRef(id: 3, section: 20, code: 'B'),
      TierRef(id: 4, section: 30, code: 'B'),
    ];
    test('срез отбирает одноимённые ярусы всех секций стеллажа', () {
      expect(tierSliceTierIds(tiers, [10, 20], 'B'), [2, 3]);
    });
    test('срез игнорирует секции вне стеллажа', () {
      expect(tierSliceTierIds(tiers, [10], 'B'), [2]);
    });
    test('срез пуст, если такого кода нет', () {
      expect(tierSliceTierIds(tiers, [10, 20], 'D'), isEmpty);
    });
    test('пересечение находит одноимённый ярус в целевой секции', () {
      expect(sameTierInSection(tiers, 20, 'B'), 3);
    });
    test('пересечение не берёт ярус чужой секции', () {
      expect(sameTierInSection(tiers, 20, 'A'), isNull);
    });
    test('пересечение null, если секции нет в списке', () {
      expect(sameTierInSection(tiers, 99, 'B'), isNull);
    });
  });
}
