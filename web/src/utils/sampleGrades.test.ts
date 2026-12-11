/** Оценки повреждения (analyzer-grading, заход 2). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import type { AuditContext } from "./ocrSampleAudit";
import { analyzeSamples } from "./sampleAnalyzer";
import { SAMPLE_COLOR_ATTENTION, SAMPLE_COLOR_FIXED, sampleGradeColor } from "./ocrRangeHelpers";

function w(text: string, x: number, y: number, wid: number, hei: number, conf = 0.9): OcrWord {
    return { text, confidence: conf, bbox: [[x, y], [x + wid, y], [x + wid, y + hei], [x, y + hei]] } as OcrWord;
}
const ZONE: AuditContext = { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] };

describe("grades", () => {
    it("эталонный чистый токен → ok", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("KBS114012120", 100, 200, 120, 96), w("KBS114012121", 100, 300, 120, 96)],
            [], ["KBS"], ZONE,
        );
        expect(res.grades.get(0)).toBe("ok");
    });
    it("авто-исправленный → fixed", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("KBS114012120", 100, 200, 120, 96), w("KBS114012121", 100, 300, 120, 96), w("KBSi14012136", 100, 400, 120, 96)],
            [], ["KBS"], ZONE,
        );
        expect(res.grades.get(3)).toBe("fixed");
    });
    it("мелкое повреждение (1 знак) → attention", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("KBS114012120", 100, 200, 120, 96), w("KBS114012121", 100, 300, 120, 96), w("KBS11401212Q", 100, 400, 120, 96)],
            [], ["KBS"], ZONE,
        );
        expect(res.grades.get(3)).toBe("attention");
    });
    it("префикс не из справочника → bad", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("KBS114012120", 100, 200, 120, 96), w("KBS114012121", 100, 300, 120, 96), w("QQQ114012119", 100, 400, 120, 96)],
            [], ["KBS"], ZONE,
        );
        expect(res.grades.get(3)).toBe("bad");
    });
    it("холодный старт (<3 эталонов) → без жёлтого", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("KBS114012120", 100, 200, 120, 96)],
            [], ["KBS"], ZONE,
        );
        expect(res.grades.get(0)).toBe("ok");
        expect(res.grades.get(1)).toBe("ok");
    });
});

describe("sampleGradeColor", () => {
    it("attention → жёлтый", () => expect(sampleGradeColor("attention")).toBe(SAMPLE_COLOR_ATTENTION));
    it("fixed → фиолетовый", () => expect(sampleGradeColor("fixed")).toBe(SAMPLE_COLOR_FIXED));
});