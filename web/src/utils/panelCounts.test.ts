import { describe, expect, it } from "vitest";

import type { EditVerdict } from "./ocrEditVerdict";
import type { WordEdit } from "./ocrTokenEdits";
import { editPanelCounts } from "./panelCounts";

const edit = (index: number): WordEdit => ({ index, original: "A" + index, text: "B" + index });
/** Вердикт с реальным контрактом: needsConfirmation смотрит на kind. */
const verdict = (kind: EditVerdict["kind"]): EditVerdict => ({
    kind,
    severity: kind === "divergent" ? "error" : "info",
    message: kind,
    original: "o",
    text: "t",
});

describe("editPanelCounts", () => {
    it("все авто-фиксы → auto = total, pending 0", () => {
        const edits = [edit(1), edit(2)];
        const verdicts = new Map([
            [1, verdict("confusable")],
            [2, verdict("ocr-fix")],
        ]);
        expect(editPanelCounts(edits, verdicts, new Set())).toEqual({ total: 2, auto: 2, manual: 0, pending: 0 });
    });

    it("ручная без подтверждения → manual и pending", () => {
        const edits = [edit(1), edit(2)];
        const verdicts = new Map([
            [1, verdict("confusable")],
            [2, verdict("divergent")],
        ]);
        expect(editPanelCounts(edits, verdicts, new Set())).toEqual({ total: 2, auto: 1, manual: 1, pending: 1 });
    });

    it("подтверждённая ручная → manual без pending", () => {
        const edits = [edit(2)];
        const verdicts = new Map([[2, verdict("divergent")]]);
        expect(editPanelCounts(edits, verdicts, new Set([2]))).toEqual({ total: 1, auto: 0, manual: 1, pending: 0 });
    });
});