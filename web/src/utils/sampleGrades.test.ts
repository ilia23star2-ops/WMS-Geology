/** Бинарные ошибки проб (list-photo-sync, заход 3). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import type { AuditContext, AuditRange } from "./ocrSampleAudit";
import { adaptAnalyzer, analyzeSamples } from "./sampleAnalyzer";
import { SAMPLE_COLOR_OK, SAMPLE_COLOR_PROBLEM, sampleGradeColor } from "./ocrRangeHelpers";

function w(text: string, x: number, y: number, wid: number, hei: number, conf = 0.9): OcrWord {
    return { text, confidence: conf, bbox: [[x, y], [x + wid, y], [x + wid, y + hei], [x, y + hei]] } as OcrWord;
}
const ZONE: AuditContext = { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] };
const R = (seq: number): AuditRange =>
    ({ id: "r" + seq, prefix: "KBS", middle: "114012", sequenceFrom: seq, sequenceTo: seq, sequenceDigits: 3, skippedSeqs: [] } as AuditRange);

describe("бинарные ошибки", () => {
    it("чистая проба, покрытая списком → ok, причин нет", () => {
        const words = [w("KBS114012119", 100, 100, 120, 96), w("KBS114012120", 100, 200, 120, 96)];
        const res = analyzeSamples(words, [R(119), R(120)], ["KBS"], ZONE);
        expect(res.grades.get(0)).toBe("ok");
        expect(res.errorReasons.get(0)).toEqual([]);
    });
    it("нет в списке → bad с причиной", () => {
        const words = [w("KBS114012119", 100, 100, 120, 96), w("KBS114012120", 100, 200, 120, 96)];
        const res = analyzeSamples(words, [], ["KBS"], ZONE);
        expect(res.grades.get(0)).toBe("bad");
        expect(res.errorReasons.get(0)).toContain("нет в списке");
    });
    it("разделитель в хвосте → bad «не разбирается»", () => {
        const words = [w("KBS114012119", 100, 100, 120, 96), w("KBS11-012120", 100, 200, 120, 96)];
        const res = analyzeSamples(words, [R(119)], ["KBS"], ZONE);
        expect(res.grades.get(1)).toBe("bad");
        expect(res.errorReasons.get(1)).toContain("не разбирается");
    });
    it("повреждение номера (1 знак к списку) → bad", () => {
        const words = [w("KBS114012119", 100, 100, 120, 96), w("KBS114012128", 100, 200, 120, 96)];
        const res = analyzeSamples(words, [R(119), R(120)], ["KBS"], ZONE);
        expect(res.grades.get(1)).toBe("bad");
        expect(res.errorReasons.get(1)).toContain("повреждение номера");
    });
});

describe("sampleGradeColor бинарно", () => {
    it("ok → зелёный", () => expect(sampleGradeColor("ok")).toBe(SAMPLE_COLOR_OK));
    it("bad → красный", () => expect(sampleGradeColor("bad")).toBe(SAMPLE_COLOR_PROBLEM));
});

describe("adaptAnalyzer: grade в связке", () => {
    it("link чистой покрытой пробы несёт ok", () => {
        const words = [w("KBS114012119", 100, 100, 120, 96), w("KBS114012120", 100, 200, 120, 96)];
        const res = analyzeSamples(words, [R(119), R(120)], ["KBS"], ZONE);
        const ad = adaptAnalyzer(res, words);
        expect(ad.links.find((l) => l.index === 0)?.grade).toBe("ok");
    });
});
describe("причины авто-фиксов и префикса (ocr-errors-ui, заход 1)", () => {
    it("двойник I→1, покрытый списком → bad с причиной авто-фикса", () => {
        const words = [w("KBS114012119", 100, 100, 120, 96), w("KBSi14012120", 100, 200, 120, 96)];
        const res = analyzeSamples(words, [R(119), R(120)], ["KBS"], ZONE);
        expect(res.grades.get(1)).toBe("bad");
        expect(res.errorReasons.get(1)).toContain("исправлено автоматически — проверь");
    });
    it("чужой префикс формата буква+цифры → причина префикса", () => {
        const words = [w("KBS114012119", 100, 100, 120, 96), w("QQQ114012119", 100, 200, 120, 96)];
        const res = analyzeSamples(words, [R(119)], ["KBS"], ZONE);
        expect(res.errorReasons.get(1)).toContain("префикс не из справочника");
    });
});
