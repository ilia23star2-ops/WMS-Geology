/// План авто-создания детей узла топологии (mobile-create-ux).
library;

/// Шаг создания: kind = section/tier/cell, parentStep = -1 → родитель диалога.
class CreateStep {
  const CreateStep({required this.kind, required this.code, required this.parentStep});
  final String kind;
  final String code;
  final int parentStep;
}

/// Буква яруса по индексу: 0 → A, 1 → B, …
String tierLetter(int i) => String.fromCharCode(65 + i);

/// Адрес ребёнка: префикс пути + код (как веб full_address).
String childAddress(String parentPrefix, String code) => parentPrefix.isEmpty ? code : "$parentPrefix / $code";

/// План детей: стеллаж → секции×ярусы×ячейки, секция → ярусы×ячейки, ярус → ячейки.
List<CreateStep> buildCreatePlan(String kind, {int sections = 0, int tiers = 0, int cells = 0}) {
  final steps = <CreateStep>[];
  if (kind == "rack") {
    for (var s = 0; s < sections; s++) {
      final secIdx = steps.length;
      steps.add(CreateStep(kind: "section", code: (s + 1).toString(), parentStep: -1));
      for (var t = 0; t < tiers; t++) {
        final tierIdx = steps.length;
        steps.add(CreateStep(kind: "tier", code: tierLetter(t), parentStep: secIdx));
        for (var c = 0; c < cells; c++) {
          steps.add(CreateStep(kind: "cell", code: (c + 1).toString(), parentStep: tierIdx));
        }
      }
    }
  } else if (kind == "section") {
    for (var t = 0; t < tiers; t++) {
      final tierIdx = steps.length;
      steps.add(CreateStep(kind: "tier", code: tierLetter(t), parentStep: -1));
      for (var c = 0; c < cells; c++) {
        steps.add(CreateStep(kind: "cell", code: (c + 1).toString(), parentStep: tierIdx));
      }
    }
  } else if (kind == "tier") {
    for (var c = 0; c < cells; c++) {
      steps.add(CreateStep(kind: "cell", code: (c + 1).toString(), parentStep: -1));
    }
  }
  return steps;
}
