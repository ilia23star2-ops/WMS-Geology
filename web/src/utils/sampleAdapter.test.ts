/** Адаптер анализатора: связка один-к-одному и единые списки (заход 4). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import type { AuditRange } from "./ocrSampleAudit";
import { adaptAnalyzer, analyzeSamples } from "./sampleAnalyzer";

function w(text: string, x: number, y: number, width = 120): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}
function range(id: string, seq: number): AuditRange {
    return { id, prefix: "KBS", middle: "114012", sequenceFrom: seq, sequenceTo: seq, sequenceDigits: 3, skippedSeqs: [] };
}

describe("adaptAnalyzer", () => {
    const words = [w("KBS114012119", 100, 100), w("KBS114012134", 100, 200), w("KBS114012135", 100, 300)];
    const ranges = [range("a", 119), range("b", 135), range("c", 120)];
    const res = analyzeSamples(words, ranges, ["KBS"], { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] });
    const ad = adaptAnalyzer(res, words);

    it("одна запись — один бокс: слово 135 связано только с b", () => {
        const forB = ad.links.filter((l) => l.rangeId === "b");
        expect(forB.length).toBe(1);
        expect(forB[0].number).toBe("KBS114012135");
        expect(ad.links.filter((l) => l.number === "KBS114012134").length).toBe(0);
    });

    it("missing и notOnPhoto согласованы со статусами", () => {
        expect(ad.missing).toContain("KBS114012134");
        expect(ad.notOnPhotoIds).toContain("c");
        expect(ad.notOnPhotoIds).not.toContain("b");
    });

    it("photoSamples = только пробы", () => {
        expect(ad.photoSamples.length).toBe(3);
    });
});