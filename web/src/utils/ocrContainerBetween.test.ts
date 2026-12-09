/** Номер тары — цифра между колонками проб внутри таблицы (заход 3). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { detectZones } from "./zoneAutoDetect";
import { extractFromZones } from "./zoneExtract";

function w(text: string, x: number, y: number, width = 120): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 24], [x, y + 24]],
    } as OcrWord;
}

const DIMS = { w: 3000, h: 2400 };

describe("цифра между колонками", () => {
    const words = [
        w("KBS114012119", 1400, 780, 160),
        w("KBS114012140", 2550, 780, 160),
        w("KBS114012122", 1400, 890, 160),
        w("KBS114012141", 2550, 890, 160),
        w("4", 2000, 1430, 30),
    ];

    it("зона номера тары создаётся", () => {
        expect(detectZones(words, DIMS, {}).found).toContain("container_number");
    });

    it("номер равен 4", () => {
        const res = detectZones(words, DIMS, {});
        expect(extractFromZones(words, res.zones).container_number).toBe("4");
    });
});

describe("номера строк не захватываются", () => {
    const words = [
        w("1", 1300, 780, 20),
        w("KBS114012119", 1400, 780, 160),
        w("2", 1300, 890, 20),
        w("KBS114012122", 1400, 890, 160),
    ];

    it("одна колонка проб — номер тары не появляется", () => {
        expect(detectZones(words, DIMS, {}).found).not.toContain("container_number");
    });
});