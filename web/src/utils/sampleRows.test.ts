import { describe, expect, it } from "vitest";
import {
    applyPreviewMarks,
    defaultSampleStatus,
    expandRangeToSamples,
    applyBulkStatus,
    manualBadgeMap,
    marksToSeqs,
    removeSeqs,
    renameSampleSeq,
    sampleStatusOf,
    splitFreeRuns,
    SAMPLE_STATUS_LABEL,
} from "./sampleRows";
import type { RangeEntry } from "../components/ocr/RangesTable";

const mk = (id: string, seq: number): RangeEntry => ({
    id, rawInput: "NV150" + String(seq).padStart(3, "0"), prefix: "NV", middle: "150",
    sequenceFrom: seq, sequenceTo: seq, sequenceDigits: 3, wellName: "150",
    allSeqs: [seq], skippedSeqs: [], selectedSeqs: [],
});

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

describe("bulk-операции", () => {
    const multi = (): RangeEntry => ({ ...mk("r1", 506), sequenceTo: 508, allSeqs: [506, 507, 508] });
    it("applyBulkStatus selected ставит выбранные и снимает отсутствие", () => {
        const r = { ...multi(), skippedSeqs: [506] };
        const out = applyBulkStatus([r], new Set(["NV150506", "NV150507"]), "selected");
        expect(out[0].selectedSeqs).toEqual([506, 507]);
        expect(out[0].skippedSeqs).toEqual([]);
    });
    it("applyBulkStatus missing ставит отсутствие и снимает выбор", () => {
        const r = { ...multi(), selectedSeqs: [507] };
        const out = applyBulkStatus([r], new Set(["NV150507"]), "missing");
        expect(out[0].skippedSeqs).toEqual([507]);
        expect(out[0].selectedSeqs).toEqual([]);
    });
    it("applyBulkStatus placed пишет override и снимает пометки", () => {
        const r = { ...multi(), skippedSeqs: [506], selectedSeqs: [507] };
        const out = applyBulkStatus([r], new Set(["NV150506", "NV150507"]), "placed");
        expect(out[0].skippedSeqs).toEqual([]);
        expect(out[0].selectedSeqs).toEqual([]);
        expect(out[0].statusOverrides).toEqual({ 506: "placed", 507: "placed" });
    });
    it("applyBulkStatus awaiting пишет override", () => {
        const out = applyBulkStatus([multi()], new Set(["NV150508"]), "awaiting");
        expect(out[0].statusOverrides).toEqual({ 508: "awaiting" });
    });
    it("sampleStatusOf: override важнее пометок и сессии", () => {
        const r = { ...multi(), skippedSeqs: [506], statusOverrides: { 506: "placed" as const } };
        expect(sampleStatusOf(r, 506, false)).toBe("placed");
        expect(sampleStatusOf(r, 507, true)).toBe("placed");
        expect(sampleStatusOf(r, 508, false)).toBe("awaiting");
    });
    it("removeSeqs удаляет коды и пустые диапазоны", () => {
        const out = removeSeqs([multi(), mk("r2", 900)], new Set(["NV150506", "NV150507", "NV150508"]));
        expect(out).toHaveLength(1);
        expect(out[0].id).toBe("r2");
    });
});

describe("manualBadgeMap", () => {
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
describe("renameSampleSeq", () => {
    const base = (): RangeEntry => ({ ...mk("r1", 506), sequenceTo: 508, allSeqs: [506, 507, 508] });
    it("перенос seq внутри того же диапазона", () => {
        const out = renameSampleSeq([base()], "r1", 506, { ...mk("r1", 509), sequenceTo: 509 });
        expect(out[0].allSeqs).toEqual([507, 508, 509]);
    });
    it("новый префикс создаёт диапазон и несёт пометку выбранной", () => {
        const r = { ...base(), selectedSeqs: [506] };
        const out = renameSampleSeq([r], "r1", 506, { ...mk("r2", 1), prefix: "TST", middle: "124" });
        expect(out[0].allSeqs).toEqual([507, 508]);
        const nw = out.find((x) => x.prefix === "TST");
        expect(nw?.allSeqs).toEqual([1]);
        expect(nw?.selectedSeqs).toEqual([1]);
        expect(nw?.rawInput).toBe("TST124001");
    });
    it("опустевший источник убирается", () => {
        const out = renameSampleSeq([mk("r2", 506)], "r2", 506, { ...mk("r3", 7), prefix: "TST", middle: "124" });
        expect(out.length).toBe(1);
        expect(out[0].prefix).toBe("TST");
    });
    it("коллизия с занятым номером — no-op", () => {
        const input = [base(), mk("r3", 509)];
        expect(renameSampleSeq(input, "r1", 506, { ...mk("r4", 509), sequenceTo: 509 })).toEqual(input);
    });
});
