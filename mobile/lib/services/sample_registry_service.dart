/// Сервис реестра проб: группировка, утилизация/восстановление (мобайл-реестр-проб).
/// Паритет веб /samples/grouped/, /samples/{id}/dispose|restore/.
library;

import "../db/catalog_dao.dart";
import "../models/sample_group.dart";
import "api_client.dart";

/// mobile-registry-p1: запись снимка grouped в кэш.
typedef GroupedCacheSave = Future<void> Function(
  int id,
  Map<String, dynamic> json,
);

/// mobile-registry-p1: чтение снимка grouped из кэша.
typedef GroupedCacheRead = Future<Map<String, dynamic>?> Function(int id);

/// Каноничный ключ кэша: страница и все фильтры.
String groupedCacheKey({
  int page = 1,
  String? sampleNumber,
  int? researchTypeId,
  int? siteId,
  String? status,
  String? workOrder,
  bool showDisposed = false,
}) {
  return [
    page.toString(),
    sampleNumber ?? "",
    researchTypeId?.toString() ?? "",
    siteId?.toString() ?? "",
    status ?? "",
    workOrder ?? "",
    showDisposed ? "1" : "0",
  ].join("|");
}

/// Стабильный положительный id записи кэша (FNV-1a).
int groupedCacheId(String key) {
  var hash = 0x811c9dc5;
  for (final unit in key.codeUnits) {
    hash = (hash ^ unit) & 0xFFFFFFFF;
    hash = (hash * 0x01000193) & 0xFFFFFFFF;
  }
  return hash & 0x7FFFFFFF;
}

class SampleRegistryService {
  SampleRegistryService({
    required this.api,
    this.saveGrouped,
    this.readGrouped,
  });
  final ApiClient api;
  final GroupedCacheSave? saveGrouped;
  final GroupedCacheRead? readGrouped;

  Future<SamplesGroupedResponse> fetchGrouped({
    int page = 1,
    String? sampleNumber,
    int? researchTypeId,
    int? siteId,
    String? status,
    String? workOrder,
    bool showDisposed = false,
  }) async {
    final params = <String, dynamic>{"page": page};
    if (sampleNumber != null && sampleNumber.isNotEmpty) {
      params["sample_number"] = sampleNumber;
    }
    if (researchTypeId != null) {
      params["research_type"] = researchTypeId;
    }
    if (siteId != null) {
      params["site"] = siteId;
    }
    if (status != null && status.isNotEmpty) {
      params["status"] = status;
    }
    if (workOrder != null && workOrder.isNotEmpty) {
      params["work_order"] = workOrder;
    }
    if (showDisposed) {
      params["show_disposed"] = "true";
    }
    final key = groupedCacheKey(
      page: page,
      sampleNumber: sampleNumber,
      researchTypeId: researchTypeId,
      siteId: siteId,
      status: status,
      workOrder: workOrder,
      showDisposed: showDisposed,
    );
    final id = groupedCacheId(key);
    final save = saveGrouped ?? _defaultSave;
    final read = readGrouped ?? _defaultRead;
    try {
      final r = await api.get<dynamic>(
        "/samples/grouped/",
        queryParameters: params,
      );
      final data = r.data;
      if (data is Map<String, dynamic>) {
        await save(id, {...data, "id": id, "_cache_key": key});
        return SamplesGroupedResponse.fromJson(data);
      }
      return const SamplesGroupedResponse(count: 0, pageSize: 20, results: []);
    } on ApiException catch (e) {
      if (!e.isNetworkError) rethrow;
      final cached = await read(id);
      if (cached == null || cached["_cache_key"] != key) rethrow;
      return SamplesGroupedResponse.fromJson(cached);
    }
  }

  static Future<void> _defaultSave(int id, Map<String, dynamic> json) {
    return CatalogDao.saveAll("samples_grouped", [json]);
  }

  static Future<Map<String, dynamic>?> _defaultRead(int id) {
    return CatalogDao.getById("samples_grouped", id);
  }

  /// Утилизация пробы (паритет веб, подтверждение с причиной).
  Future<void> disposeSample(int id, String reason) async {
    await api.post<dynamic>(
      "/samples/$id/dispose/",
      data: {"disposal_reason": reason},
    );
  }

  /// Восстановление утилизированной пробы (паритет веб).
  Future<void> restoreSample(int id) async {
    await api.post<dynamic>("/samples/$id/restore/");
  }
}
