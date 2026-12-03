import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/utils/create_plan.dart";

void main() {
  test("rack 2x3: секции и ярусы с родителем-шагом", () {
    final p = buildCreatePlan("rack", sections: 2, tiers: 3);
    expect(p.length, 8);
    expect(p[0].kind, "section");
    expect(p[0].code, "1");
    expect(p[0].parentStep, -1);
    expect(p[1].kind, "tier");
    expect(p[1].code, "A");
    expect(p[1].parentStep, 0);
    expect(p[4].kind, "section");
    expect(p[5].parentStep, 4);
  });
  test("section: ярусы буквами", () {
    final p = buildCreatePlan("section", tiers: 4);
    expect(p.map((s) => s.code).toList(), ["A", "B", "C", "D"]);
  });
  test("rack 1x2x2: ячейки под каждым ярусом", () {
    final p = buildCreatePlan("rack", sections: 1, tiers: 2, cells: 2);
    expect(p.length, 7);
    expect(p[2].kind, "cell");
    expect(p[2].parentStep, 1);
    expect(p[4].code, "B");
    expect(p[4].parentStep, 0);
    expect(p[5].parentStep, 4);
  });
  test("childAddress: префикс + код", () {
    expect(childAddress("B4 / 1 / 1 / A", "2"), "B4 / 1 / 1 / A / 2");
    expect(childAddress("", "1"), "1");
  });
  test("tier: ячейки номерами", () {
    final p = buildCreatePlan("tier", cells: 3);
    expect(p.map((s) => s.code).toList(), ["1", "2", "3"]);
  });
}
