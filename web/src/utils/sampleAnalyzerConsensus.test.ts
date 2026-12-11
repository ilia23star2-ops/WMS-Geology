/** Палитра А через консенсус в анализаторе (analyzer-consensus, заход 2). */
import { describe, expect, it } from "vitest";
import type { OcrWord, OcrZone } from "../api/ocr";
import { analyzeSamples } from "./sampleAnalyzer";

const zone = { type: "sample", bbox: [[0, 0], [1000, 0], [1000, 2000], [0, 2000]] } as OcrZone;
const w = (text: string, y: number, confidence: number): OcrWord =>
    ({ text, confidence, bbox: [[10, y], [300, y], [300, y + 40], [10, y + 40]] } as OcrWord);

const WORDS = [
    w("KBS114012119", 10, 0.93),
    w("KBS114012133", 110, 0.72),
    w("KBS114012140", 210, 0.95),
    w("KBS114012141", 310, 0.94),
    w("RESF[01212", 410, 0.38),
];

describe("analyzeSamples + консенсус (палитра А)", () => {
    const res = analyzeSamples(WORDS, [], ["KBS"], { zones: [zone] });
    it("чистая группа: зелёный", () => {
        expect(res.grades.get(0)).toBe("ok");
        expect(res.grades.get(1)).toBe("ok");
    });
    it("мусор с разделителем: красный", () => {
        expect(res.grades.get(4)).toBe("bad");
    });
    it("одиночная чистая проба: fallback списка даёт зелёный", () => {
        const one = analyzeSamples([w("KBS114012119", 10, 0.9)], [], ["KBS"], { zones: [zone] });
        expect(one.grades.get(0)).toBe("ok");
    });
});