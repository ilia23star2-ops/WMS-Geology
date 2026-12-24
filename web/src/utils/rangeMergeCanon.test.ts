import { describe, expect, it } from "vitest";
import { mergeRangeRows } from "./rangeMerge";
import type { RangeEntry } from "../components/ocr/RangesTable";

// Код пробы = prefix + middle + pad(seq, digits): "NV" + "150" + "506".
const parsed = (id: string, seq: number): RangeEntry => ({
    id, rawInput: "NV150" + String(seq).padStart(3, "0"), prefix: "NV", middle: "150",
    sequenceFrom: seq, sequenceTo: seq, sequenceDigits: 3,
    allSeqs: [seq], skippedSeqs: [], selectedSeqs: [], wellName: "150",
});
const raw = (id: string, token: string): RangeEntry => ({
    id, rawInput: token, prefix: "", middle: "",
    sequenceFrom: 0, sequenceTo: 0, sequenceDigits: 0,
    allSeqs: [], skippedSeqs: [], selectedSeqs: [], wellName: null,
});

describe("mergeRangeRows: дедуп по канону (И-12)", () => {
    it("сырая строка с чистым токеном вытесняется разобранным из prev", () => {
        const out = mergeRangeRows([parsed("p", 506)], [], [raw("r", "NV150506")]);
        expect(out).toHaveLength(1);
        expect(out[0].id).toBe("p");
    });
    it("сырая строка с чистым токеном вытесняется разобранным из added", () => {
        const out = mergeRangeRows([], [parsed("p", 506)], [raw("r", "NV150506")]);
        expect(out).toHaveLength(1);
        expect(out[0].id).toBe("p");
    });
    it("регистр и пробелы сырья не мешают дедупу", () => {
        const out = mergeRangeRows([parsed("p", 506)], [], [raw("r", " nv150506 ")]);
        expect(out).toHaveLength(1);
    });
    it("непокрытый сырой токен остаётся в списке", () => {
        const out = mergeRangeRows([parsed("p", 506)], [], [raw("r", "NV150999")]);
        expect(out).toHaveLength(2);
    });
});