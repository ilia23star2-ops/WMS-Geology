/** Матч плана правки по кириллица→латиница (list-photo-sync, заход 1). */
import { describe, expect, it } from "vitest";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { findStaleRange, makeRawRows, planSampleEdit } from "./ocrTokenEdits";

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
describe("makeRawRows / findStaleRange (заход 5)", () => {
    it("неразобранные становятся сырыми строками, дедуп по канону", () => {
        const rows = makeRawRows(["KES11-012122", "KES11-012122", "XESF012125"], ["KBS114012119"]);
        expect(rows).toHaveLength(2);
        expect(rows[0].prefix).toBe("");
        expect(rows[0].rawInput).toBe("KES11-012122");
    });
    it("findStaleRange находит строку по кириллическому rawInput", () => {
        const found = findStaleRange([rawRange("KBE11-012123")], "КБЭ11-012123", "KBS114012123");
        expect(found?.id).toBe("r1");
    });
    it("findStaleRange не находит чужую строку", () => {
        expect(findStaleRange([rawRange("KBE11-012123")], "QQQ999", "KBS999999999")).toBeUndefined();
    });
});
describe("canon OCR-двойники O/0 и I/1 (задача 127)", () => {
    it("правка находит сырую строку: в слове буква O, в строке ноль", () => {
        const plan = planSampleEdit([rawRange("PRS06501077")], "PRSO6501077", ["PNS06501077"]);
        expect(plan.kind).toBe("update");
    });
    it("makeRawRows не плодит вторую строку для того же токена с буквой O", () => {
        expect(makeRawRows(["PRS06501077"], ["PRSO6501077"])).toHaveLength(0);
    });
    it("findStaleRange находит строку через двойник O/0", () => {
        const found = findStaleRange([rawRange("PRS06501077")], "PRSO6501077", "PNS06501077");
        expect(found?.id).toBe("r1");
    });
    it("буква I внутри префикса не сворачивается в единицу", () => {
        expect(makeRawRows(["ICP123"], ["1CP123"])).toHaveLength(1);
    });
});