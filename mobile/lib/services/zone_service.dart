/// Сервис напольных зон (zones-mobile заход 1, чтение).
library;

import "../models/zone.dart";
import "api_client.dart";

class ZoneService {
  ZoneService({required ApiClient api}) : _api = api;
  final ApiClient _api;

  Future<List<Zone>> fetchZones() async {
    final r = await _api.get<dynamic>("/storage/zones/");
    return zoneListPayload(r.data).map(Zone.fromJson).toList();
  }

  Future<List<ZoneRow>> fetchZoneRows() async {
    final r = await _api.get<dynamic>("/storage/zone-rows/");
    return zoneListPayload(r.data).map(ZoneRow.fromJson).toList();
  }

  Future<ZoneScheme> fetchZoneScheme(int zoneId) async {
    final r = await _api.get<dynamic>("/storage/zones/" + zoneId.toString() + "/scheme/");
    return ZoneScheme.fromJson(r.data as Map<String, dynamic>);
  }
}
