/// Сервис контекстных подсказок ввода (мобайл-смарт-саггест).
/// Паритет веб /storage/suggestions/ с фильтрами участок/Н/З/ТИ.
library;

import "../models/smart_suggestions.dart";
import "api_client.dart";

class SuggestionService {
  SuggestionService({required this.api});
  final ApiClient api;

  Future<SmartSuggestions> fetchSuggestions({int? siteId, String? workOrder, String? researchType}) async {
    final params = <String, dynamic>{};
    if (siteId != null) params["site"] = siteId;
    if (workOrder != null && workOrder.isNotEmpty) params["work_order"] = workOrder;
    if (researchType != null && researchType.isNotEmpty) params["research_type"] = researchType;
    final r = await api.get<dynamic>("/storage/suggestions/", queryParameters: params);
    final data = r.data;
    return data is Map<String, dynamic> ? SmartSuggestions.fromJson(data) : SmartSuggestions.empty;
  }
}
