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
        const res = analyzeSamples(words, [], ["KBS"], { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] });
        const r = buildPerRow(res, words, OPTS);
        expect(r.rows.length).toBe(1);
        expect(r.rows[0].rawInput).toBe("KBS114012119");
        expect(r.raw.length).toBe(0);
    });
    it("битая проба → raw-строка, не теряется", () => {
        // preNormalize чинит кириллицу-по-справочнику, поэтому raw-кейс на нечинимом XES.
        const words = [w("QQQ114012125", 100)];
        const res = analyzeSamples(words, [], ["KBS"], { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] });
        const r = buildPerRow(res, words, OPTS);
        expect(r.rows.length).toBe(0);
        expect(r.raw.length).toBe(1);
        expect(r.raw[0].raw).toBe("QQQ114012125");
    });
    it("склейка помечается merged", () => {
        const words = [w("KBS114012119", 100), w("KBs4012135", 300, 204)];
        const res = analyzeSamples(words, [], ["KBS"], { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] });
        const r = buildPerRow(res, words, OPTS);
        expect(r.raw.some((x) => x.merged)).toBe(true);
    });
    it("rows + raw = числу проб фото", () => {
        const words = [w("KBS114012119", 100), w("KБS114012120", 200)];
        const res = analyzeSamples(words, [], ["KBS"], { zones: [{ type: "sample", bbox: [[0, 0], [9999, 0], [9999, 9999], [0, 9999]] }] });
        const r = buildPerRow(res, words, OPTS);
        expect(r.rows.length + r.raw.length).toBe(res.entries.length);
    });
});