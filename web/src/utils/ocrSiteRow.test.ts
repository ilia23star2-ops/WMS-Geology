/** Участок: однословная строка «Участок Петрокаменский» и matchSiteCode (заход 4). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { detectZones, matchSiteCode } from "./zoneAutoDetect";

function w(text: string, x: number, y: number, width = 200): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}

const DIMS = { w: 600, h: 500 };
const SITES = [
    { code: "PTD", name: "Петрокаменский" },
    { code: "KBS", name: "Крутобережный" },
];

describe("matchSiteCode", () => {
    it("имя внутри текста зоны даёт код", () => {
        expect(matchSiteCode("Участок Петрокаменский", SITES)).toBe("PTD");
    });

    it("точный код совпадает", () => {
        expect(matchSiteCode("PTD", SITES)).toBe("PTD");
    });

    it("Н/З участком не считается", () => {
        expect(matchSiteCode("21-ПКАМ-00097", SITES)).toBeNull();
    });
});

describe("однословная строка участка", () => {
    const words = [
        w("Участок Петрокаменский", 150, 140, 220),
        w("PTD020085307", 150, 220, 150),
    ];

    it("зона участка создаётся из одного слова", () => {
        const res = detectZones(words, DIMS, { sites: SITES });
        expect(res.found).toContain("site");
    });
});