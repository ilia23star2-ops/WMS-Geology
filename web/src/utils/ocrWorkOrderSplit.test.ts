/** Н/З со скобками и из нескольких слов: «24-КРУТ 00740 (ДА)» (workorder-split). */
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

describe("pickScalar order: скобки и несколько слов", () => {
    it("24-КРУТ 00740 (ДА) даёт Н/З с печатным пробелом", () => {
        expect(pickScalar("24-КРУТ 00740 (ДА)", "order")).toBe("24-КРУТ 00740");
    });

    it("однословный Н/З не меняется", () => {
        expect(pickScalar("21-ПКАМ-00097", "order")).toBe("21-ПКАМ-00097");
    });

    it("ноль вместо O по-прежнему чинится", () => {
        expect(pickScalar("Н-з J 02-КОПТО0098", "order")).toBe("02-КОПТ00098");
    });
});

describe("этикетка 81 целиком", () => {
    const words = [
        w("Ng", 200, 20, 30),
        w("24-КРУТ 00740 (ДА)", 100, 60, 260),
        w("KBS114012119", 150, 220, 150),
    ];

    it("зона Н/З создаётся", () => {
        expect(detectZones(words, DIMS, {}).found).toContain("work_order_coded");
    });

    it("Н/З извлекается как 24-КРУТ 00740", () => {
        const ex = extractFromZones(words, detectZones(words, DIMS, {}).zones);
        expect(ex.work_order_coded).toBe("24-КРУТ 00740");
    });
});