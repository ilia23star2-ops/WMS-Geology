/// Модели напольных зон (zones-mobile заход 1): зоны, ряды, схема мест/стопок.
library;

class Zone {
  const Zone({required this.id, required this.room, required this.code, required this.name, this.description});
  final int id;
  final int room;
  final String code;
  final String name;
  final String? description;
  factory Zone.fromJson(Map<String, dynamic> j) => Zone(
    id: (j["id"] as num).toInt(),
    room: (j["room"] as num).toInt(),
    code: (j["code"] ?? "") as String,
    name: (j["name"] ?? j["code"] ?? "") as String,
    description: ((j["description"] ?? "") as String).trim().isEmpty ? null : ((j["description"] ?? "") as String).trim(),
  );
}

class ZoneRow {
  const ZoneRow({required this.id, required this.zone, required this.code, required this.orientation, this.description});
  final int id;
  final int zone;
  final String code;
  final String orientation;
  final String? description;
  factory ZoneRow.fromJson(Map<String, dynamic> j) => ZoneRow(
    id: (j["id"] as num).toInt(),
    zone: (j["zone"] as num).toInt(),
    code: (j["code"] ?? "") as String,
    orientation: (j["orientation"] ?? "horizontal") as String,
    description: ((j["description"] ?? "") as String).trim().isEmpty ? null : ((j["description"] ?? "") as String).trim(),
  );
}

class ZoneSchemeLevel {
  const ZoneSchemeLevel({required this.containerId, required this.level, this.number, this.nz, this.research});
  final int containerId;
  final int level;
  final String? number;
  final String? nz;
  final String? research;
  factory ZoneSchemeLevel.fromJson(Map<String, dynamic> j) => ZoneSchemeLevel(
    containerId: (j["container_id"] as num).toInt(),
    level: (j["level"] as num).toInt(),
    number: j["number"] as String?,
    nz: j["nz"] as String?,
    research: j["research"] as String?,
  );
}

class ZoneSchemePlace {
  const ZoneSchemePlace({required this.id, required this.code, required this.count, required this.levels, this.description});
  final int id;
  final int code;
  final int count;
  final String? description;
  final List<ZoneSchemeLevel> levels;
  factory ZoneSchemePlace.fromJson(Map<String, dynamic> j) => ZoneSchemePlace(
    id: (j["id"] as num).toInt(),
    code: (j["code"] as num).toInt(),
    count: (j["count"] as num).toInt(),
    description: ((j["description"] ?? "") as String).trim().isEmpty ? null : ((j["description"] ?? "") as String).trim(),
    levels: ((j["levels"] ?? []) as List).map((e) => ZoneSchemeLevel.fromJson(e as Map<String, dynamic>)).toList(),
  );
}

class ZoneSchemeRow {
  const ZoneSchemeRow({required this.id, required this.code, required this.orientation, required this.places, this.description});
  final int id;
  final String code;
  final String orientation;
  final String? description;
  final List<ZoneSchemePlace> places;
  factory ZoneSchemeRow.fromJson(Map<String, dynamic> j) => ZoneSchemeRow(
    id: (j["id"] as num).toInt(),
    code: (j["code"] ?? "") as String,
    orientation: (j["orientation"] ?? "horizontal") as String,
    description: ((j["description"] ?? "") as String).trim().isEmpty ? null : ((j["description"] ?? "") as String).trim(),
    places: ((j["places"] ?? []) as List).map((e) => ZoneSchemePlace.fromJson(e as Map<String, dynamic>)).toList(),
  );
}

class ZoneScheme {
  const ZoneScheme({required this.id, required this.code, required this.rows});
  final int id;
  final String code;
  final List<ZoneSchemeRow> rows;
  factory ZoneScheme.fromJson(Map<String, dynamic> j) => ZoneScheme(
    id: (j["id"] as num).toInt(),
    code: (j["code"] ?? "") as String,
    rows: ((j["rows"] ?? []) as List).map((e) => ZoneSchemeRow.fromJson(e as Map<String, dynamic>)).toList(),
  );
}

/// Ответ списка: массив или {results: [...]} (пагинация).
List<Map<String, dynamic>> zoneListPayload(dynamic data) {
  final list = data is List ? data : (data as Map<String, dynamic>)["results"] as List;
  return list.map((e) => e as Map<String, dynamic>).toList();
}
