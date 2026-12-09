/** Н/З: OCR читает ноль как O — 02-КОПТО0098 → 02-КОПТ00098 (заход 7). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { detectZones } from "./zoneAutoDetect";
import { extractFromZones, pickScalar } from "./zoneExtract";

function w(text: string, x: number, y: number, width = 200): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}

const DIMS = { w: 600, h: 500 };

describe("pickScalar order: ноль вместо O", () => {
    it("02-КОПТО0098 становится 02-КОПТ00098", () => {
        expect(pickScalar("02-КОПТО0098", "order")).toBe("02-КОПТ00098");
    });

    it("из строки с меткой берётся исправленный Н/З", () => {
        expect(pickScalar("Н-з J 02-КОПТО0098", "order")).toBe("02-КОПТ00098");
    });

    it("Н/З без путаницы не меняется", () => {
        expect(pickScalar("21-ПКАМ-00097", "order")).toBe("21-ПКАМ-00097");
    });
});

describe("этикетка 77 целиком", () => {
    const words = [
        w("Nё3/2", 200, 20, 70),
        w("Н-з J 02-КОПТО0098", 100, 60, 260),
        w("KPD534002410", 150, 220, 150),
    ];

    it("Н/З извлекается как 02-КОПТ00098", () => {
        const ex = extractFromZones(words, detectZones(words, DIMS, {}).zones);
        expect(ex.work_order_coded).toBe("02-КОПТ00098");
    });
});