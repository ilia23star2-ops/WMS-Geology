/** Н/З с путаницей букв и цифр в хвосте: 02-НЕЙВООООб → 02-НЕЙВ00006 (заход 2). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { detectZones } from "./zoneAutoDetect";
import { extractFromZones, normalizeWorkOrder } from "./zoneExtract";

function w(text: string, x: number, y: number, width = 200): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}

const DIMS = { w: 600, h: 500 };

describe("normalizeWorkOrder", () => {
    it("хвост из букв О и б становится цифрами", () => {
        expect(normalizeWorkOrder("02-НЕЙВООООб")).toBe("02-НЕЙВ00006");
    });

    it("Н/З без путаницы не меняется", () => {
        expect(normalizeWorkOrder("02-КОПТ00098")).toBe("02-КОПТ00098");
    });

    it("не-Н/З не угадывается", () => {
        expect(normalizeWorkOrder("2025ГОД")).toBeNull();
    });
});

describe("этикетка 76 целиком", () => {
    const words = [w("02-НЕЙВООООб", 150, 60, 260), w("NV150506", 150, 220, 150)];

    it("Н/З извлекается как 02-НЕЙВ00006", () => {
        const ex = extractFromZones(words, detectZones(words, DIMS, {}).zones);
        expect(ex.work_order_coded).toBe("02-НЕЙВ00006");
    });
});