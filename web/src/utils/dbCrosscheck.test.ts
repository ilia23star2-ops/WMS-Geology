/** Помощник сверки с БД (ocr db-crosscheck, заход 1). */
import { describe, expect, it } from "vitest";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { existingNumberSet, existingNumbers, existingRangeIds } from "./dbCrosscheck";

const range = (id: string, seq: number): RangeEntry =>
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

const brief = (n: string) => ({
    id: 1,
    sample_number: n,
    research_type: 1,
    container_number: "A-1",
    status: "IN_STORAGE",
    well_name: "114012",
    work_order_number: null,
});

describe("dbCrosscheck", () => {
    it("existingNumberSet канонизирует регистр", () => {
        const set = existingNumberSet([brief("kbs114012119")]);
        expect(set.has("KBS114012119")).toBe(true);
    });
    it("existingRangeIds помечает строку с существующим номером", () => {
        const set = existingNumberSet([brief("KBS114012119")]);
        const ids = existingRangeIds([range("a", 119), range("b", 120)], set);
        expect([...ids]).toEqual(["a"]);
    });
    it("existingNumbers фильтрует только присутствующие", () => {
        const set = existingNumberSet([brief("KBS114012119")]);
        expect(existingNumbers(["KBS114012119", "KBS114012999"], set)).toEqual(["KBS114012119"]);
    });
});