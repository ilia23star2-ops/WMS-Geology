import { describe, expect, it } from "vitest";
import {
    applyPreviewMarks,
    defaultSampleStatus,
    expandRangeToSamples,
    marksToSeqs,
    SAMPLE_STATUS_LABEL,
} from "./sampleRows";

const parsed = {
    prefix: "NV", middle: "150", sequenceFrom: 506, sequenceTo: 508, sequenceDigits: 3, wellName: "150",
};

describe("defaultSampleStatus", () => {
    it("ячейка в сессии — размещены", () => {
        expect(defaultSampleStatus(true)).toBe("placed");
    });
    it("без ячейки — ожидают размещения", () => {
        expect(defaultSampleStatus(false)).toBe("awaiting");
    });
});

describe("expandRangeToSamples", () => {
    it("диапазон разбивается на отдельные пробы с кодами", () => {
        const rows = expandRangeToSamples(parsed, false);
        expect(rows.map((r) => r.code)).toEqual(["NV150506", "NV150507", "NV150508"]);
        expect(rows.map((r) => r.seq)).toEqual([506, 507, 508]);
    });
    it("статус по умолчанию — из ячейки сессии", () => {
        const rows = expandRangeToSamples(parsed, true);
        expect(rows.every((r) => r.status === "placed")).toBe(true);
    });
});

describe("applyPreviewMarks", () => {
    it("пометки превью ставят отсутствует/выбрана", () => {
        const rows = expandRangeToSamples(parsed, false);
        const out = applyPreviewMarks(rows, { 506: "missing", 508: "selected" });
        expect(out.map((r) => r.status)).toEqual(["missing", "awaiting", "selected"]);
    });
    it("нет пометки — статус не меняется", () => {
        const rows = expandRangeToSamples(parsed, true);
        expect(applyPreviewMarks(rows, {}).map((r) => r.status)).toEqual(["placed", "placed", "placed"]);
    });
});

describe("marksToSeqs", () => {
    it("пометки в границах диапазона → skipped/selected", () => {
        const out = marksToSeqs({ 506: "missing", 508: "selected" }, 506, 508);
        expect(out.skippedSeqs).toEqual([506]);
        expect(out.selectedSeqs).toEqual([508]);
    });
    it("пометки вне диапазона игнорируются", () => {
        const out = marksToSeqs({ 999: "missing" }, 506, 508);
        expect(out.skippedSeqs).toEqual([]);
        expect(out.selectedSeqs).toEqual([]);
    });
});

describe("SAMPLE_STATUS_LABEL", () => {
    it("все статусы имеют русские подписи", () => {
        expect(Object.values(SAMPLE_STATUS_LABEL).every((s) => s.length > 0)).toBe(true);
        expect(SAMPLE_STATUS_LABEL.selected).toBe("Выбрана");
    });
});