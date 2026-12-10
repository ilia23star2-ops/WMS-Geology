/** Raw-строки (пустой префикс): нет фантомных номеров, вне аудита/approve. */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { auditSamples, rangeNumbers, rangeNumberSet, type AuditRange } from "./ocrSampleAudit";
import { buildSampleGroups } from "./ocrRangeHelpers";
import { analyzeSamples } from "./sampleAnalyzer";

const RAW: AuditRange = { id: "raw1", prefix: "", middle: "XESF012125", sequenceFrom: 1, sequenceTo: 1, sequenceDigits: 1, skippedSeqs: [] };
const OK: AuditRange = { id: "ok1", prefix: "KBS", middle: "114012", sequenceFrom: 119, sequenceTo: 119, sequenceDigits: 3, skippedSeqs: [] };
function w(text: string): OcrWord {
    return { text, confidence: 0.9, bbox: [[100, 100], [220, 100], [220, 196], [100, 196]] } as OcrWord;
}

describe("raw-строки (пустой префикс)", () => {
    it("rangeNumbers пуст — нет фантомных raw+1", () => {
        expect(rangeNumbers(RAW)).toEqual([]);
        expect(Array.from(rangeNumberSet([RAW, OK]))).toEqual(["KBS114012119"]);
    });
    it("аудит: raw не notOnPhoto, не аномалия, не дубль", () => {
        const a = auditSamples([w("KBS114012119")], [RAW, OK], ["KBS"]);
        expect(a.notOnPhotoIds).not.toContain("raw1");
        expect(a.anomalyIds).not.toContain("raw1");
        expect(a.duplicateIds).toEqual([]);
    });
    it("buildSampleGroups пропускает raw — approve без мусора", () => {
        const full = (r: AuditRange): RangeEntry => ({
            ...r,
            rawInput: r.middle,
            allSeqs: [r.sequenceFrom],
            selectedSeqs: [],
            wellName: null,
        });
        const groups = buildSampleGroups([full(RAW), full(OK)], false);
        expect(groups.length).toBe(1);
        expect(groups[0].prefix).toBe("KBS");
    });
    it("анализатор: raw = unknown, notOnPhoto не раздут", () => {
        const res = analyzeSamples([w("KBS114012119")], [RAW, OK], ["KBS"], { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] });
        expect(res.rangeStatus.get("raw1")).toBe("unknown");
        expect(res.counts.notOnPhoto).toBe(0);
    });
});