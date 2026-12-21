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
    it("все авто-фиксы → auto = total", () => {
        const edits = [edit(1), edit(2)];
        const verdicts = new Map([
            [1, verdict("confusable")],
            [2, verdict("ocr-fix")],
        ]);
        expect(editPanelCounts(edits, verdicts)).toEqual({ total: 2, auto: 2, manual: 0 });
    });

    it("расхождение с фото считается ручной правкой", () => {
        const edits = [edit(1), edit(2)];
        const verdicts = new Map([
            [1, verdict("confusable")],
            [2, verdict("divergent")],
        ]);
        expect(editPanelCounts(edits, verdicts)).toEqual({ total: 2, auto: 1, manual: 1 });
    });

    // Было: «подтверждённая ручная → manual без pending». Подтверждения убраны (1.141).
    it("счётчика «не подтверждено» больше нет", () => {
        const edits = [edit(2)];
        const verdicts = new Map([[2, verdict("divergent")]]);
        expect(Object.keys(editPanelCounts(edits, verdicts)).sort()).toEqual(["auto", "manual", "total"]);
    });
});