/** Честные счётчики проб (ocr-errors-ui, заход 6). */
import { describe, expect, it } from "vitest";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { honestCounts } from "../hooks/useSampleHints";

const parsed = (id: string, seq: number): RangeEntry =>
({
    id,
    rawInput: "KBS114012" + seq,
    prefix: "KBS",
    middle: "114012",
    sequenceFrom: seq,
    sequenceTo: seq,
    sequenceDigits: 3,
    wellName: "114012",
    allSeqs: [seq],
    skippedSeqs: [],
    selectedSeqs: [],
} as RangeEntry);
const raw = (id: string, text: string): RangeEntry =>
({
    id,
    rawInput: text,
    prefix: "",
    middle: text,
    sequenceFrom: 1,
    sequenceTo: 1,
    sequenceDigits: 1,
    wellName: null,
    allSeqs: [1],
    skippedSeqs: [],
    selectedSeqs: [],
} as RangeEntry);

describe("honestCounts", () => {
    it("сырые строки = ждут ручной правки, не входят в покрытые", () => {
        const hc = honestCounts([parsed("a", 119), raw("b", "KES11-012122")], 3, [
            "KES11-012122",
            "KBS114012120",
        ]);
        expect(hc.awaiting).toBe(1);
        expect(hc.missingHonest).toBe(1);
        expect(hc.covered).toBe(1);
    });
    it("лишние = разобранные сверх покрытых", () => {
        const hc = honestCounts([parsed("a", 119), parsed("b", 120)], 1, []);
        expect(hc.extra).toBe(1);
    });
    it("всё сведено → нули", () => {
        const hc = honestCounts([parsed("a", 119)], 1, []);
        expect(hc.missingHonest).toBe(0);
        expect(hc.extra).toBe(0);
        expect(hc.covered).toBe(1);
    });
    // Кейс задачи 127: OCR читает ноль как букву O — счётчик не должен врать.
    it("сырая строка с буквой O покрывает недостающий номер с нулём", () => {
        const hc = honestCounts([raw("b", "PRSO6501077")], 1, ["PRS06501077"]);
        expect(hc.missingHonest).toBe(0);
        expect(hc.awaiting).toBe(1);
    });
    it("похожий, но другой номер не считается покрытым", () => {
        const hc = honestCounts([raw("b", "PRSO6501077")], 2, ["PRS06501078"]);
        expect(hc.missingHonest).toBe(1);
    });
});