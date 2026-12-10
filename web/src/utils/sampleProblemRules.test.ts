/** Реестр причин и детектор склейки строк (заход 1). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { classifyProblem } from "./sampleProblemRules";
import { analyzeSamples } from "./sampleAnalyzer";

const CTX = { prefixes: ["KBS"], pitch: 96 };
const tok = (raw: string, height: number, confidence: number) => ({
    raw,
    number: raw,
    height,
    confidence,
});

describe("classifyProblem: приоритет причин", () => {
    it("склейка важнее всего", () => {
        expect(classifyProblem(tok("KBs  4012135", 204, 0.4), CTX).id).toBe("merged-rows");
    });
    it("кириллица в префиксе", () => {
        expect(classifyProblem(tok("KБS114012119", 96, 0.83), CTX).id).toBe("prefix-homoglyph");
    });
    it("двойник в хвосте", () => {
        expect(classifyProblem(tok("KBSi14012136", 88, 0.67), CTX).id).toBe("tail-confusable");
    });
    it("разделители", () => {
        expect(classifyProblem(tok("KES11-012122", 106, 0.46), CTX).id).toBe("separators");
    });
    it("низкая уверенность", () => {
        expect(classifyProblem(tok("RESf01212", 102, 0.19), CTX).id).toBe("low-confidence");
    });
});

describe("анализатор: склейка", () => {
    function w(text: string, y: number, h: number): OcrWord {
        return { text, confidence: 0.5, bbox: [[100, y], [220, y], [220, y + h], [100, y + h]] } as OcrWord;
    }
    it("двойной bbox = 2 пробы в счётчике и в merged", () => {
        const words = [w("KBS114012119", 100, 96), w("KBS114012120", 200, 96), w("KBs4012135", 300, 204)];
        const res = analyzeSamples(words, [], ["KBS"], { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] });
        expect(res.merged.length).toBe(1);
        expect(res.counts.photo).toBe(4);
    });
    it("обычные высоты не дают склейку", () => {
        const words = [w("KBS114012119", 100, 96), w("KBS114012120", 200, 96)];
        const res = analyzeSamples(words, [], ["KBS"], { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] });
        expect(res.merged.length).toBe(0);
        expect(res.counts.photo).toBe(2);
    });
});