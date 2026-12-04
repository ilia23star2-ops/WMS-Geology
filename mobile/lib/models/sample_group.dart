/// Модели группировки проб (мобайл-реестр-проб).
/// Паритет веб /samples/grouped/.
library;

/// Подписи статусов проб (паритет веб).
const Map<String, String> kSampleStatusLabels = {
  "IN_STORAGE": "На хранении",
  "IN_TRANSIT": "В пути",
  "DISPOSED": "Утилизирована",
  "PENDING_PLACEMENT": "Ожидает размещения",
  "SELECTED": "Выбрана",
};

/// Подписи статусов тары в группах (паритет веб).
const Map<String, String> kGroupContainerStatusLabels = {
  "PENDING_FILLING": "Ожидает заполнения",
  "PENDING_PLACEMENT": "Ожидает размещения",
  "ACTIVE": "Активна",
  "IN_TRANSIT": "В пути",
  "ISSUED": "Выдана",
};

/// Типы Н/З (паритет веб).
const Map<String, String> kGroupWorkOrderTypeLabels = {
  "INCOMING": "Входящий",
  "CODED": "Текущий",
};

class GroupedWorkOrder {
  const GroupedWorkOrder({required this.id, required this.number, required this.type});
  final int id;
  final String number;
  final String type;
  factory GroupedWorkOrder.fromJson(Map<String, dynamic> j) => GroupedWorkOrder(id: (j["id"] as num).toInt(), number: (j["number"] ?? "") as String, type: (j["type"] ?? "") as String);
}

class GroupedResearchType {
  const GroupedResearchType({required this.id, required this.code, required this.name});
  final int id;
  final String code;
  final String name;
  factory GroupedResearchType.fromJson(Map<String, dynamic> j) => GroupedResearchType(id: (j["id"] as num).toInt(), code: (j["code"] ?? "") as String, name: (j["name"] ?? "") as String);
}

class GroupedContainerBrief {
  const GroupedContainerBrief({required this.id, required this.number, required this.status, this.cellId});
  final int id;
  final String? number;
  final String status;
  final int? cellId;
  factory GroupedContainerBrief.fromJson(Map<String, dynamic> j) => GroupedContainerBrief(id: (j["id"] as num).toInt(), number: j["number"] as String?, status: (j["status"] ?? "") as String, cellId: (j["cell_id"] as num?)?.toInt());
}

class GroupedSampleBrief {
  const GroupedSampleBrief({required this.id, required this.sampleNumber, required this.status, required this.updatedAt});
  final int id;
  final String sampleNumber;
  final String status;
  final String updatedAt;
  factory GroupedSampleBrief.fromJson(Map<String, dynamic> j) => GroupedSampleBrief(id: (j["id"] as num).toInt(), sampleNumber: (j["sample_number"] ?? "") as String, status: (j["status"] ?? "") as String, updatedAt: (j["updated_at"] ?? "") as String);
}

class GroupedContainer {
  const GroupedContainer({required this.container, required this.location, required this.samples});
  final GroupedContainerBrief container;
  final String location;
  final List<GroupedSampleBrief> samples;
  factory GroupedContainer.fromJson(Map<String, dynamic> j) => GroupedContainer(container: GroupedContainerBrief.fromJson(j["container"] as Map<String, dynamic>), location: (j["location"] ?? "") as String, samples: ((j["samples"] ?? []) as List).map((e) => GroupedSampleBrief.fromJson(e as Map<String, dynamic>)).toList());
}

class SampleGroup {
  const SampleGroup({required this.workOrder, required this.researchType, required this.totalSamples, required this.containers});
  final GroupedWorkOrder? workOrder;
  final GroupedResearchType researchType;
  final int totalSamples;
  final List<GroupedContainer> containers;

  /// Ключ группы (паритет веб: Н/З + ТИ).
  String get key => "${workOrder?.id ?? "none"}-${researchType.id}";

  factory SampleGroup.fromJson(Map<String, dynamic> j) => SampleGroup(workOrder: j["work_order"] is Map<String, dynamic> ? GroupedWorkOrder.fromJson(j["work_order"] as Map<String, dynamic>) : null, researchType: GroupedResearchType.fromJson(j["research_type"] as Map<String, dynamic>), totalSamples: (j["total_samples"] as num?)?.toInt() ?? 0, containers: ((j["containers"] ?? []) as List).map((e) => GroupedContainer.fromJson(e as Map<String, dynamic>)).toList());
}

class SamplesGroupedResponse {
  const SamplesGroupedResponse({required this.count, required this.pageSize, required this.results});
  final int count;
  final int pageSize;
  final List<SampleGroup> results;
  factory SamplesGroupedResponse.fromJson(Map<String, dynamic> j) => SamplesGroupedResponse(count: (j["count"] as num?)?.toInt() ?? 0, pageSize: (j["page_size"] as num?)?.toInt() ?? 20, results: ((j["results"] ?? []) as List).map((e) => SampleGroup.fromJson(e as Map<String, dynamic>)).toList());
}
