import "package:flutter_test/flutter_test.dart";
import "package:wms_geology_mobile/models/print_batch.dart";

void main() {
  test("parses batch with items", () {
    final b = PrintBatch.fromJson({
      "id": 1, "batch_number": "PB-0001", "name": "Партия 1",
      "print_type": "LABELS", "status": "READY",
      "total_items": 2, "total_pages": 1, "comment": "ок",
      "items": [{"id": 10, "container": 5, "container_number": "T-001", "position": 1}],
      "created_at": "2026-12-04T10:00:00",
    });
    expect(b.batchNumber, "PB-0001");
    expect(b.items.single.containerNumber, "T-001");
    expect(b.totalPages, 1);
  });
  test("page defaults", () {
    final p = PrintBatchPage.fromJson(const {});
    expect(p.count, 0);
    expect(p.results, isEmpty);
  });
  test("type labels parity", () {
    expect(kPrintTypeLabels["LABELS"], "Этикетки");
    expect(kPrintTypeLabels["QR_ONLY"], "QR-сетка");
  });
  test("status labels parity", () {
    expect(kPrintBatchStatusLabels["DRAFT"], "Черновик");
    expect(kPrintBatchStatusLabels["READY"], "Готов к печати");
    expect(kPrintBatchStatusLabels["PRINTED"], "Напечатан");
    expect(kPrintBatchStatusLabels["CANCELLED"], "Отменён");
  });
}
