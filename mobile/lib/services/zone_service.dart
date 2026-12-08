/// Сервис напольных зон (zones-mobile заход 1, чтение).
library;

import "../db/catalog_dao.dart";
import "../models/zone.dart";
import "api_client.dart";
import "catalog_service.dart";

/// Payload создания/правки сущности зоны (паритет web ZoneEntityDialog).
Map<String, dynamic> zoneEntityPayload({
  required String kind,
  required String code,
  String name = "",
  String orientation = "horizontal",
  String description = "",
  int? parentId,
}) {
  final payload = <String, dynamic>{
    "code": kind == "floor-place" ? int.tryParse(code) ?? code : code,
    "description": description,
  };
  if (kind == "zone") {
    payload["name"] = name;
    if (parentId != null) payload["room"] = parentId;
  } else if (kind == "zone-row") {
    payload["orientation"] = orientation == "vertical"
        ? "vertical"
        : "horizontal";
    if (parentId != null) payload["zone"] = parentId;
  } else if (parentId != null) {
    payload["row"] = parentId;
  }
  return payload;
}

/// Путь коллекции сущности зоны (паритет web zones API).
String zoneEntityPath(String kind) => kind == "zone"
    ? "/storage/zones/"
    : kind == "zone-row"
    ? "/storage/zone-rows/"
    : "/storage/floor-places/";

/// offline-uuid-4д: kind диалога → kind каталога.
String zoneCatalogKind(String kind) => switch (kind) {
  "zone" => "zone",
  "zone-row" => "zone_row",
  _ => "floor_place",
};

/// Результат создания зоны (онлайн/в очереди).
class ZoneCreateResult {
  const ZoneCreateResult({required this.id, required this.queued});
  final int id;
  final bool queued;
}

typedef ZoneCatalogCreate = Future<CreatedCatalogItem> Function(
  String kind,
  Map<String, dynamic> payload,
);

/// zones-offline-read: запись списка в кэш справочников.
typedef ZoneCacheSave = Future<void> Function(
  String kind,
  List<Map<String, dynamic>> items,
);

/// zones-offline-read: чтение списка из кэша справочников.
typedef ZoneCacheRead = Future<List<Map<String, dynamic>>> Function(
  String kind,
);

/// zones-offline-read: запись JSON схемы зоны в кэш.
typedef ZoneSchemeSave = Future<void> Function(
  int zoneId,
  Map<String, dynamic> json,
);

/// zones-offline-read: чтение JSON схемы зоны из кэша.
typedef ZoneSchemeRead = Future<Map<String, dynamic>?> Function(int zoneId);

/// Вид кэша для схемы зоны (отдельный вид, prune его не трогает).
const String kZoneSchemeKind = "zone_scheme";

class ZoneService {
  ZoneService({
    required this.api,
    this.createCatalog,
    this.saveCache,
    this.readCache,
    this.saveScheme,
    this.readScheme,
  });
  final ApiClient api;
  final ZoneCatalogCreate? createCatalog;
  final ZoneCacheSave? saveCache;
  final ZoneCacheRead? readCache;
  final ZoneSchemeSave? saveScheme;
  final ZoneSchemeRead? readScheme;

  /// zones-offline-read: онлайн кэшируем список, при сетевой ошибке читаем кэш.
  /// Ошибки не-сети (401/400) пробрасываются — кэш их не маскирует.
  Future<List<Map<String, dynamic>>> _fetchList(
    String path,
    String kind,
  ) async {
    final save = saveCache ?? CatalogDao.saveAll;
    final read = readCache ?? CatalogDao.getAll;
    try {
      final r = await api.get<dynamic>(path);
      final items = zoneListPayload(r.data);
      await save(kind, items);
      return items;
    } on ApiException catch (e) {
      if (!e.isNetworkError) rethrow;
      return await read(kind);
    }
  }

  Future<List<Zone>> fetchZones() async {
    final items = await _fetchList("/storage/zones/", "zone");
    return items.map(Zone.fromJson).toList();
  }

  Future<List<ZoneRow>> fetchZoneRows() async {
    final items = await _fetchList("/storage/zone-rows/", "zone_row");
    return items.map(ZoneRow.fromJson).toList();
  }

  String _path(String kind) => zoneEntityPath(kind);

  Future<ZoneCreateResult> createZoneEntity(
    String kind,
    Map<String, dynamic> payload,
  ) async {
    final create =
        createCatalog ??
        (String k, Map<String, dynamic> p) => CatalogService(api).create(k, p);
    final item = await create(zoneCatalogKind(kind), payload);
    return ZoneCreateResult(id: item.id, queued: item.queued);
  }

  Future<void> updateZoneEntity(
    String kind,
    int id,
    Map<String, dynamic> payload,
  ) async {
    await api.patch<dynamic>("${_path(kind)}$id/", data: payload);
  }

  Future<void> deleteZoneEntity(String kind, int id) async {
    await api.delete<dynamic>("${_path(kind)}$id/");
  }

  /// zones-offline-read: схема зоны кэшируется целиком (вид zone_scheme).
  /// Офлайн отдаём кэш; если кэша нет — пробрасываем ошибку, а не пустую схему.
  Future<ZoneScheme> fetchZoneScheme(int zoneId) async {
    final save = saveScheme ?? _defaultSaveScheme;
    final read = readScheme ?? _defaultReadScheme;
    try {
      final r = await api.get<dynamic>("/storage/zones/$zoneId/scheme/");
      final json = r.data as Map<String, dynamic>;
      await save(zoneId, json);
      return ZoneScheme.fromJson(json);
    } on ApiException catch (e) {
      if (!e.isNetworkError) rethrow;
      final cached = await read(zoneId);
      if (cached == null) rethrow;
      return ZoneScheme.fromJson(cached);
    }
  }

  static Future<void> _defaultSaveScheme(
    int zoneId,
    Map<String, dynamic> json,
  ) {
    return CatalogDao.saveAll(kZoneSchemeKind, [json]);
  }

  static Future<Map<String, dynamic>?> _defaultReadScheme(int zoneId) {
    return CatalogDao.getById(kZoneSchemeKind, zoneId);
  }
}
