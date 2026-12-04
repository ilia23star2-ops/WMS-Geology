import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/widgets/smart_suggestion_field.dart";

void main() {
  test("filters by substring case-insensitive", () {
    final v = filterSmartOptions(["TST0001", "tst0002", "AAA"], "tst");
    expect(v, ["TST0001", "tst0002", "tst"]);
  });
  test("adds raw input when missing", () {
    final v = filterSmartOptions(["TST0001"], "NEW");
    expect(v, ["NEW"]);
  });
  test("keeps input present in options once", () {
    final v = filterSmartOptions(["TST0001"], "TST0001");
    expect(v, ["TST0001"]);
  });
  test("empty input returns all options", () {
    final v = filterSmartOptions(["A", "B"], "");
    expect(v, ["A", "B"]);
  });
}
