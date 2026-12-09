/** Guard зазора: вертикальный ряд цифр (п/п) не становится номером тары (фото 74). */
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

describe("вертикальный ряд цифр в зазоре", () => {
    const words = [
        w("TST1320901", 300, 700, 160),
        w("TST1320904", 900, 700, 160),
        w("TST1320902", 300, 800, 160),
        w("TST1320905", 900, 800, 160),
        w("4", 700, 700, 20),
        w("5", 700, 800, 20),
        w("6", 700, 900, 20),
        w("1", 500, 300, 20),
    ];

    it("ряд п/п игнорируется, берётся цифра выше таблицы", () => {
        const res = detectZones(words, DIMS, {});
        expect(extractFromZones(words, res.zones).container_number).toBe("1");
    });
});

describe("без цифры выше таблицы", () => {
    const words = [
        w("TST1320901", 300, 700, 160),
        w("TST1320904", 900, 700, 160),
        w("4", 700, 700, 20),
        w("5", 700, 800, 20),
    ];

    it("номер тары не появляется", () => {
        expect(detectZones(words, DIMS, {}).found).not.toContain("container_number");
    });
});