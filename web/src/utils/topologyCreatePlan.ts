/**
 * План авто-создания детей узла топологии (web-create-ux).
 * Паритет с mobile buildCreatePlan: стеллаж → секции×ярусы×ячейки,
 * секция → ярусы×ячейки, ярус → ячейки.
 */
export interface CreateStep {
    kind: "section" | "tier" | "cell";
    code: string;
    /** -1 — родитель диалога, иначе индекс шага. */
    parentStep: number;
}

/** Буква яруса по индексу: 0 → A, 1 → B, … */
export function tierLetter(i: number): string {
    return String.fromCharCode(65 + i);
}

/** Адрес ребёнка: префикс пути + код (как full_address). */
export function childAddress(parentPrefix: string, code: string): string {
    return parentPrefix ? `${parentPrefix} / ${code}` : code;
}

export function buildCreatePlan(
    kind: "rack" | "section" | "tier",
    counts: { sections?: number; tiers?: number; cells?: number },
): CreateStep[] {
    const sections = counts.sections ?? 0;
    const tiers = counts.tiers ?? 0;
    const cells = counts.cells ?? 0;
    const steps: CreateStep[] = [];
    if (kind === "rack") {
        for (let s = 0; s < sections; s++) {
            const secIdx = steps.length;
            steps.push({ kind: "section", code: String(s + 1), parentStep: -1 });
            for (let t = 0; t < tiers; t++) {
                const tierIdx = steps.length;
                steps.push({ kind: "tier", code: tierLetter(t), parentStep: secIdx });
                for (let c = 0; c < cells; c++) {
                    steps.push({ kind: "cell", code: String(c + 1), parentStep: tierIdx });
                }
            }
        }
    } else if (kind === "section") {
        for (let t = 0; t < tiers; t++) {
            const tierIdx = steps.length;
            steps.push({ kind: "tier", code: tierLetter(t), parentStep: -1 });
            for (let c = 0; c < cells; c++) {
                steps.push({ kind: "cell", code: String(c + 1), parentStep: tierIdx });
            }
        }
    } else if (kind === "tier") {
        for (let c = 0; c < cells; c++) {
            steps.push({ kind: "cell", code: String(c + 1), parentStep: -1 });
        }
    }
    return steps;
}
