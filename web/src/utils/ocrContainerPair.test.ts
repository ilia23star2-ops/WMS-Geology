/** Номер тары из соседних слов: «6 ящ.» (ocr-autozones-header, заход 3). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { detectZones } from "./zoneAutoDetect";
import { extractFromZones, parseContainerLabel } from "./zoneExtract";

function w(text: string, x: number, y: number, width = 40): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}

const DIMS = { w: 600, h: 400 };
const TYPES = ["Ящик"];

describe("parseContainerLabel: завершающая точка", () => {
    it("6 ящ. даёт тип и номер", () => {
        const r = parseContainerLabel("6 ящ.", TYPES);
        expect(r.containerType).toBe("Ящик");
        expect(r.containerNumber).toBe("6");
    });

    it("Ящ.1 по-прежнему разбирается", () => {
        const r = parseContainerLabel("Ящ.1", TYPES);
        expect(r.containerType).toBe("Ящик");
        expect(r.containerNumber).toBe("1");
    });
});

describe("этикетка 80: 6 и ящ. отдельными словами", () => {
    const words = [w("6", 100, 20, 20), w("ящ.", 130, 20, 40), w("BRS7306069", 100, 200, 150)];
    const ctx = { containerTypes: TYPES };

    it("пара слов становится зоной номера тары", () => {
        expect(detectZones(words, DIMS, ctx).found).toContain("container_number");
    });

    it("номер равен 6", () => {
        const res = detectZones(words, DIMS, ctx);
        expect(extractFromZones(words, res.zones, TYPES).container_number).toBe("6");
    });

    it("тип тары определён как Ящик", () => {
        const res = detectZones(words, DIMS, ctx);
        expect(extractFromZones(words, res.zones, TYPES).container_type).toBe("Ящик");
    });
});