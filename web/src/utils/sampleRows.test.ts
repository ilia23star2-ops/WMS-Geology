import { describe, expect, it } from "vitest";
import {
    applyPreviewMarks,
    defaultSampleStatus,
    expandRangeToSamples,
    manualBadgeMap,
    marksToSeqs,
    splitFreeRuns,
    SAMPLE_STATUS_LABEL,
} from "./sampleRows";
import type { RangeEntry } from "../components/ocr/RangesTable";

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

describe("manualBadgeMap", () => {
    const mk = (id: string, seq: number): RangeEntry => ({
        id, rawInput: "NV150" + String(seq).padStart(3, "0"), prefix: "NV", middle: "150",
        sequenceFrom: seq, sequenceTo: seq, sequenceDigits: 3, wellName: "150",
        allSeqs: [seq], skippedSeqs: [], selectedSeqs: [],
    });
    it("продолжает после максимума фото-бейджей", () => {
        const order = new Map([["P1", 1], ["P2", 2]]);
        const m = manualBadgeMap([mk("a", 506), mk("b", 507)], order);
        expect(m.get("NV150506")).toBe(3);
        expect(m.get("NV150507")).toBe(4);
    });
    it("пустой порядок фото — нумерация с 1", () => {
        const m = manualBadgeMap([mk("a", 506)], new Map());
        expect(m.get("NV150506")).toBe(1);
    });
    it("фото-коды не получают ручных номеров", () => {
        const m = manualBadgeMap([mk("a", 506)], new Map([["NV150506", 5]]));
        expect(m.has("NV150506")).toBe(false);
    });
});

describe("splitFreeRuns", () => {
    it("без занятых — один кусок", () => {
        expect(splitFreeRuns(900, 905, new Set())).toEqual([{ from: 900, to: 905 }]);
    });
    it("занятые в середине режут на куски", () => {
        expect(splitFreeRuns(900, 905, new Set([901, 902]))).toEqual([{ from: 900, to: 900 }, { from: 903, to: 905 }]);
    });
    it("всё занято — кусков нет", () => {
        expect(splitFreeRuns(900, 902, new Set([900, 901, 902]))).toEqual([]);
    });
});

describe("SAMPLE_STATUS_LABEL", () => {
    it("все статусы имеют русские подписи", () => {
        expect(Object.values(SAMPLE_STATUS_LABEL).every((s) => s.length > 0)).toBe(true);
        expect(SAMPLE_STATUS_LABEL.selected).toBe("Выбрана");
    });
});