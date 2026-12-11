/** Матч плана правки по кириллица→латиница (list-photo-sync, заход 1). */
import { describe, expect, it } from "vitest";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { planSampleEdit } from "./ocrTokenEdits";

const rawRange = (rawInput: string): RangeEntry =>
({
    id: "r1",
    rawInput,
    prefix: "",
    middle: rawInput,
    sequenceFrom: 1,
    sequenceTo: 1,
    sequenceDigits: 1,
    wellName: null,
    allSeqs: [1],
    skippedSeqs: [],
    selectedSeqs: [],
} as RangeEntry);

describe("planSampleEdit canon cyr→lat", () => {
    it("кириллический сырой токен находит свою строку → update, не add", () => {
        const plan = planSampleEdit([rawRange("KBE11-012123")], "КБЭ11-012123", ["KBS114012123"]);
        expect(plan.kind).toBe("update");
    });
    it("если такой пробы нет — add", () => {
        const plan = planSampleEdit([rawRange("KBE11-012123")], "XXX999", ["KBS999999999"]);
        expect(plan.kind).toBe("add");
    });
});