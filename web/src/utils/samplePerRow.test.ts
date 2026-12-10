/** По-пробные строки: разбираемые в rows, битые в raw, склейка помечена. */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { analyzeSamples } from "./sampleAnalyzer";
import { buildPerRow } from "./samplePerRow";

function w(text: string, y: number, h = 96): OcrWord {
    return { text, confidence: 0.9, bbox: [[100, y], [220, y], [220, y + h], [100, y + h]] } as OcrWord;
}
const OPTS = { laboratoryPrefixes: ["KBS"], siteMatchPatterns: [], hasIncomingWorkOrder: false };

describe("buildPerRow", () => {
    it("разбираемая проба → строка с сырым текстом", () => {
        const words = [w("KBS114012119", 100)];
        const res = analyzeSamples(words, [], ["KBS"]);
        const r = buildPerRow(res, words, OPTS);
        expect(r.rows.length).toBe(1);
        expect(r.rows[0].rawInput).toBe("KBS114012119");
        expect(r.raw.length).toBe(0);
    });
    it("битая проба → raw-строка, не теряется", () => {
        const words = [w("KБS114012119", 100)];
        const res = analyzeSamples(words, [], ["KBS"]);
        const r = buildPerRow(res, words, OPTS);
        expect(r.rows.length).toBe(0);
        expect(r.raw.length).toBe(1);
        expect(r.raw[0].raw).toBe("KБS114012119");
    });
    it("склейка помечается merged", () => {
        const words = [w("KBS114012119", 100), w("KBs4012135", 300, 204)];
        const res = analyzeSamples(words, [], ["KBS"]);
        const r = buildPerRow(res, words, OPTS);
        expect(r.raw.some((x) => x.merged)).toBe(true);
    });
    it("rows + raw = числу проб фото", () => {
        const words = [w("KBS114012119", 100), w("KБS114012120", 200)];
        const res = analyzeSamples(words, [], ["KBS"]);
        const r = buildPerRow(res, words, OPTS);
        expect(r.rows.length + r.raw.length).toBe(res.entries.length);
    });
});