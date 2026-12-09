/** Тип исследования: ДГ на этикетке, ГД в справочнике (заход 6). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { detectZones, matchResearchCode } from "./zoneAutoDetect";

function w(text: string, x: number, y: number, width = 60): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}

const DIMS = { w: 600, h: 500 };
const TYPES = [
    { code: "АД", name: "АД" },
    { code: "ГД", name: "ГД" },
    { code: "ДА", name: "ДА" },
    { code: "ICP", name: "ICP" },
];

describe("matchResearchCode", () => {
    it("ДГ находит ГД перестановкой", () => {
        expect(matchResearchCode("ДГ", TYPES)).toBe("ГД");
    });

    it("точное совпадение важнее перестановки", () => {
        expect(matchResearchCode("ДА", TYPES)).toBe("ДА");
        expect(matchResearchCode("АД", TYPES)).toBe("АД");
    });

    it("незнакомый код не угадывается", () => {
        expect(matchResearchCode("XYZ", TYPES)).toBeNull();
    });

    it("длинный токен не считается типом", () => {
        expect(matchResearchCode("KPD534002410", TYPES)).toBeNull();
    });
});

describe("детектор с ДГ на фото", () => {
    const words = [w("ДГ", 220, 100, 40), w("KPD534002410", 150, 220, 150)];

    it("зона типа исследования создаётся", () => {
        const res = detectZones(words, DIMS, { researchTypes: TYPES });
        expect(res.found).toContain("research_type");
    });

    it("без справочника зона не создаётся", () => {
        const res = detectZones(words, DIMS, {});
        expect(res.found).not.toContain("research_type");
    });
});