import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/models/sample_group.dart";

void main() {
  test("parses nested grouped response", () {
    final r = SamplesGroupedResponse.fromJson({
      "count": 1, "page_size": 20,
      "results": [{
        "work_order": {"id": 5, "number": "TST0001", "type": "CODED"},
        "research_type": {"id": 2, "code": "ШЛ", "name": "Шлиховое"},
        "total_samples": 3,
        "containers": [{"container": {"id": 9, "number": "T-001", "status": "ACTIVE", "cell_id": 7}, "location": "B4/1/1/A/1", "samples": [{"id": 11, "sample_number": "TAA-1", "status": "IN_STORAGE", "updated_at": "2026-12-01T10:00:00"}]}],
      }],
    });
    final g = r.results.single;
    expect(r.count, 1);
    expect(g.workOrder?.number, "TST0001");
    expect(g.researchType.code, "ШЛ");
    expect(g.containers.single.samples.single.sampleNumber, "TAA-1");
    expect(g.containers.single.container.cellId, 7);
    expect(g.key, "5-2");
  });
  test("null work order key uses none", () {
    final g = SampleGroup.fromJson({"work_order": null, "research_type": {"id": 3, "code": "К", "name": "Керн"}, "total_samples": 0, "containers": []});
    expect(g.key, "none-3");
  });
  test("empty response defaults", () {
    final r = SamplesGroupedResponse.fromJson(const {});
    expect(r.count, 0);
    expect(r.pageSize, 20);
    expect(r.results, isEmpty);
  });
  test("labels parity with web", () {
    expect(kSampleStatusLabels["DISPOSED"], "Утилизирована");
    expect(kSampleStatusLabels["PENDING_PLACEMENT"], "Ожидает размещения");
    expect(kGroupContainerStatusLabels["ACTIVE"], "Активна");
    expect(kGroupWorkOrderTypeLabels["INCOMING"], "Входящий");
  });
}
