/** Зазор между колонками — только для двухколоночных старых этикеток (заход 2). */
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

describe("четыре колонки: зазор выключен", () => {
    const words = [
        w("TST1320901", 300, 700, 160),
        w("TST1320904", 900, 700, 160),
        w("TST1320907", 1500, 700, 160),
        w("TST1320910", 2100, 700, 160),
        w("TST1320902", 300, 800, 160),
        w("TST1320905", 900, 800, 160),
        w("TST1320908", 1500, 800, 160),
        w("10", 1900, 700, 30),
        w("1", 500, 300, 20),
    ];

    it("одиночная п/п в зазоре не берётся, номер из строки выше", () => {
        const res = detectZones(words, DIMS, {});
        expect(extractFromZones(words, res.zones).container_number).toBe("1");
    });
});

describe("две колонки: зазор работает", () => {
    const words = [
        w("KBS114012119", 1400, 780, 160),
        w("KBS114012140", 2550, 780, 160),
        w("KBS114012122", 1400, 890, 160),
        w("KBS114012141", 2550, 890, 160),
        w("4", 2000, 1430, 30),
    ];

    it("рукописная цифра между колонками — номер тары", () => {
        const res = detectZones(words, DIMS, {});
        expect(extractFromZones(words, res.zones).container_number).toBe("4");
    });
});