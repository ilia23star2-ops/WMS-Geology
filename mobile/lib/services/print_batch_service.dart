/// Сервис партий печати (мобайл-партии-печати).
/// Паритет веб /labels/print-batches/ + локальный PDF-контур.
library;

import "../models/print_batch.dart";
import "api_client.dart";

class PrintBatchService {
  PrintBatchService({required this.api});
  final ApiClient api;

  Future<PrintBatchPage> fetchBatches({int page = 1, String? status}) async {
    final params = <String, dynamic>{"page": page};
    if (status != null && status.isNotEmpty) params["status"] = status;
    final r = await api.get<dynamic>("/labels/print-batches/", queryParameters: params);
    final data = r.data;
    return data is Map<String, dynamic> ? PrintBatchPage.fromJson(data) : const PrintBatchPage(count: 0, results: []);
  }

  Future<PrintBatch> fetchBatch(int id) async {
    final r = await api.get<dynamic>("/labels/print-batches/$id/");
    return PrintBatch.fromJson(r.data as Map<String, dynamic>);
  }

  Future<PrintBatch> createBatch(String printType) async {
    final r = await api.post<dynamic>("/labels/print-batches/", data: {"print_type": printType});
    return PrintBatch.fromJson(r.data as Map<String, dynamic>);
  }

  Future<PrintBatch> addContainers(int batchId, List<int> containerIds, {bool force = false}) async {
    final r = await api.post<dynamic>("/labels/print-batches/$batchId/add-containers/", data: {"container_ids": containerIds, "force": force});
    return PrintBatch.fromJson(r.data as Map<String, dynamic>);
  }

  Future<PrintBatch> removeContainer(int batchId, int containerId) async {
    final r = await api.post<dynamic>("/labels/print-batches/$batchId/remove-container/", data: {"container_id": containerId});
    return PrintBatch.fromJson(r.data as Map<String, dynamic>);
  }

  Future<PrintBatch> markReady(int batchId) async {
    final r = await api.post<dynamic>("/labels/print-batches/$batchId/mark-ready/");
    return PrintBatch.fromJson(r.data as Map<String, dynamic>);
  }

  Future<PrintBatch> cancelBatch(int batchId) async {
    final r = await api.post<dynamic>("/labels/print-batches/$batchId/cancel/");
    return PrintBatch.fromJson(r.data as Map<String, dynamic>);
  }

  Future<PrintBatch> markPrinted(int batchId) async {
    final r = await api.post<dynamic>("/labels/print-batches/$batchId/mark-printed/");
    return PrintBatch.fromJson(r.data as Map<String, dynamic>);
  }

  Future<PrintBatch> updateBatch(int id, {String? name, String? comment}) async {
    final data = <String, dynamic>{};
    if (name != null) data["name"] = name;
    if (comment != null) data["comment"] = comment;
    final r = await api.patch<dynamic>("/labels/print-batches/$id/", data: data);
    return PrintBatch.fromJson(r.data as Map<String, dynamic>);
  }

  Future<void> deleteBatch(int id) async {
    await api.delete<dynamic>("/labels/print-batches/$id/");
  }

  /// PDF партии (серверный контур, паритет веб).
  Future<List<int>> downloadPdf(int batchId) => api.download("/labels/print-batches/$batchId/pdf/");
}
