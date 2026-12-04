import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/models/smart_suggestions.dart";

void main() {
  test("parses all five lists", () {
    final s = SmartSuggestions.fromJson({
      "work_orders": ["TST0001", "TST0002"],
      "work_orders_incoming": ["02-Тест001"],
      "research_types": ["ШЛ"],
      "samples": ["TAA-A34076001"],
      "wells": ["Скв-1"],
    });
    expect(s.workOrders, ["TST0001", "TST0002"]);
    expect(s.workOrdersIncoming.single, "02-Тест001");
    expect(s.researchTypes.single, "ШЛ");
    expect(s.samples.single, "TAA-A34076001");
    expect(s.wells.single, "Скв-1");
  });
  test("empty json gives empty lists", () {
    final s = SmartSuggestions.fromJson(const {});
    expect(s.workOrders, isEmpty);
    expect(s.samples, isEmpty);
  });
  test("non-list values ignored", () {
    final s = SmartSuggestions.fromJson({"work_orders": "oops", "samples": 42});
    expect(s.workOrders, isEmpty);
    expect(s.samples, isEmpty);
  });
  test("numbers coerced to strings", () {
    final s = SmartSuggestions.fromJson({"wells": [1, 2]});
    expect(s.wells, ["1", "2"]);
  });
}
