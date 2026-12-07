/// Модели партий печати (мобайл-партии-печати).
/// Паритет веб /labels/print-batches/.
library;

/// Подписи типов печати (паритет веб).
const Map<String, String> kPrintTypeLabels = {
  "LABELS": "Этикетки",
  "QR_ONLY": "QR-сетка",
};

/// Подписи статусов партии печати (паритет веб).
const Map<String, String> kPrintBatchStatusLabels = {
  "DRAFT": "Черновик",
  "READY": "Готов к печати",
  "PRINTED": "Напечатан",
  "CANCELLED": "Отменён",
};

class PrintBatchItem {
  const PrintBatchItem({required this.id, required this.container, required this.containerNumber, required this.position});
  final int id;
  final int container;
  final String containerNumber;
  final int position;
  factory PrintBatchItem.fromJson(Map<String, dynamic> j) => PrintBatchItem(id: (j["id"] as num).toInt(), container: (j["container"] as num).toInt(), containerNumber: (j["container_number"] ?? "") as String, position: (j["position"] as num?)?.toInt() ?? 0);
}

class PrintBatch {
  const PrintBatch({required this.id, required this.batchNumber, required this.name, required this.printType, required this.status, required this.totalItems, required this.totalPages, required this.comment, required this.items, required this.createdAt});
  final int id;
  final String batchNumber;
  final String name;
  final String printType;
  final String status;
  final int totalItems;
  final int totalPages;
  final String comment;
  final List<PrintBatchItem> items;
  final String createdAt;
  factory PrintBatch.fromJson(Map<String, dynamic> j) => PrintBatch(id: (j["id"] as num).toInt(), batchNumber: (j["batch_number"] ?? "") as String, name: (j["name"] ?? "") as String, printType: (j["print_type"] ?? "") as String, status: (j["status"] ?? "") as String, totalItems: (j["total_items"] as num?)?.toInt() ?? 0, totalPages: (j["total_pages"] as num?)?.toInt() ?? 0, comment: (j["comment"] ?? "") as String, items: ((j["items"] ?? []) as List).map((e) => PrintBatchItem.fromJson(e as Map<String, dynamic>)).toList(), createdAt: (j["created_at"] ?? "") as String);
}

class PrintBatchPage {
  const PrintBatchPage({required this.count, required this.results});
  final int count;
  final List<PrintBatch> results;
  factory PrintBatchPage.fromJson(Map<String, dynamic> j) => PrintBatchPage(count: (j["count"] as num?)?.toInt() ?? 0, results: ((j["results"] ?? []) as List).map((e) => PrintBatch.fromJson(e as Map<String, dynamic>)).toList());
}
