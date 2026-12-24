import { describe, expect, it } from "vitest";
import { mergeRangeRows } from "./rangeMerge";
import type { RangeEntry } from "../components/ocr/RangesTable";

const raw = (input: string): RangeEntry => ({
    id: "r-" + input, rawInput: input, prefix: "", middle: "",
    sequenceFrom: 0, sequenceTo: 0, sequenceDigits: 0,
    allSeqs: [], skippedSeqs: [], selectedSeqs: [], wellName: "",
});
const parsed = (input: string, seq: number): RangeEntry => ({
    id: "p-" + input, rawInput: input, prefix: "NV", middle: "",
    sequenceFrom: seq, sequenceTo: seq, sequenceDigits: 6,
    allSeqs: [seq], skippedSeqs: [], selectedSeqs: [], wellName: "",
});

describe("mergeRangeRows", () => {
    it("разобранный диапазон вытесняет сырой дубль префилла", () => {
        const out = mergeRangeRows([raw("NV150506")], [parsed("NV150506", 150506)], []);
        expect(out).toHaveLength(1);
        expect(out[0].allSeqs).toEqual([150506]);
    });
    it("не дублирует уже разобранные номера", () => {
        const prev = [parsed("NV150506", 150506)];
        expect(mergeRangeRows(prev, [parsed("NV150506", 150506)], [])).toBe(prev);
    });
    it("сырые строки без разбора остаются", () => {
        const prev = [raw("КРивой")];
        expect(mergeRangeRows(prev, [], [raw("КРивой")])).toHaveLength(1);
    });
});