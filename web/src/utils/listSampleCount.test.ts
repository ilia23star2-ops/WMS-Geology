/** Счётчик проб списка: разбираемые номера + raw-строки (заход 9). */
import { describe, expect, it } from "vitest";
import type { AuditRange } from "./ocrSampleAudit";
import { listSampleCount } from "./ocrRangeHelpers";

const R = (id: string, prefix: string, from: number, to: number, skipped: number[] = []): AuditRange => ({
    id, prefix, middle: "114012", sequenceFrom: from, sequenceTo: to, sequenceDigits: 3, skippedSeqs: skipped,
});

describe("listSampleCount", () => {
    it("диапазон 119-121 = 3 пробы", () => {
        expect(listSampleCount([R("a", "KBS", 119, 121)])).toBe(3);
    });
    it("raw-строка считается одной пробой", () => {
        expect(listSampleCount([R("raw", "", 1, 1)])).toBe(1);
    });
    it("смешанный список: 3 + raw = 4", () => {
        expect(listSampleCount([R("a", "KBS", 119, 121), R("raw", "", 1, 1)])).toBe(4);
    });
    it("пропущенные seq исключаются", () => {
        expect(listSampleCount([R("a", "KBS", 119, 121, [120])])).toBe(2);
    });
});