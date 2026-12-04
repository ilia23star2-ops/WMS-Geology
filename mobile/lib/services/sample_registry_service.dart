/// Сервис реестра проб: группировка, утилизация/восстановление (мобайл-реестр-проб).
/// Паритет веб /samples/grouped/, /samples/{id}/dispose|restore/.
library;

import "../models/sample_group.dart";
import "api_client.dart";

class SampleRegistryService {
  SampleRegistryService({required this.api});
  final ApiClient api;

  Future<SamplesGroupedResponse> fetchGrouped({int page = 1, String? sampleNumber, int? researchTypeId, int? siteId, String? status, String? workOrder, bool showDisposed = false}) async {
    final params = <String, dynamic>{"page": page};
    if (sampleNumber != null && sampleNumber.isNotEmpty) params["sample_number"] = sampleNumber;
    if (researchTypeId != null) params["research_type"] = researchTypeId;
    if (siteId != null) params["site"] = siteId;
    if (status != null && status.isNotEmpty) params["status"] = status;
    if (workOrder != null && workOrder.isNotEmpty) params["work_order"] = workOrder;
    if (showDisposed) params["show_disposed"] = "true";
    final r = await api.get<dynamic>("/samples/grouped/", queryParameters: params);
    final data = r.data;
    return data is Map<String, dynamic> ? SamplesGroupedResponse.fromJson(data) : const SamplesGroupedResponse(count: 0, pageSize: 20, results: []);
  }

  /// Утилизация пробы (паритет веб, подтверждение с причиной).
  Future<void> disposeSample(int id, String reason) async {
    await api.post<dynamic>("/samples/$id/dispose/", data: {"disposal_reason": reason});
  }

  /// Восстановление утилизированной пробы (паритет веб).
  Future<void> restoreSample(int id) async {
    await api.post<dynamic>("/samples/$id/restore/");
  }
}
