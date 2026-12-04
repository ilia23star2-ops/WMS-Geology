/// Модель контекстных подсказок ввода (mobile-smart-suggestions).
/// Паритет ответа веб /storage/suggestions/.
library;

class SmartSuggestions {
  const SmartSuggestions({required this.workOrders, required this.workOrdersIncoming, required this.researchTypes, required this.samples, required this.wells});

  final List<String> workOrders;
  final List<String> workOrdersIncoming;
  final List<String> researchTypes;
  final List<String> samples;
  final List<String> wells;

  static const SmartSuggestions empty = SmartSuggestions(workOrders: [], workOrdersIncoming: [], researchTypes: [], samples: [], wells: []);

  static List<String> _strs(dynamic v) => v is List ? v.map((e) => e.toString()).toList() : const <String>[];

  factory SmartSuggestions.fromJson(Map<String, dynamic> j) => SmartSuggestions(
    workOrders: _strs(j["work_orders"]),
    workOrdersIncoming: _strs(j["work_orders_incoming"]),
    researchTypes: _strs(j["research_types"]),
    samples: _strs(j["samples"]),
    wells: _strs(j["wells"]),
  );
}
