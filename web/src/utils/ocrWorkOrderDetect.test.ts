/** Н/З с дефисом и ведущим номером: разбор реальных этикеток (ocr-autozones-header). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { detectZones, labelKind } from "./zoneAutoDetect";
import { extractFromZones, pickScalar } from "./zoneExtract";

function w(text: string, x: number, y: number, width = 60): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}

const DIMS = { w: 600, h: 400 };

describe("метка Н/З", () => {
    it("узнаёт Н-з с дефисом, Н/З и НЗ", () => {
        expect(labelKind("Н-З")).toBe("work_order_coded");
        expect(labelKind("Н/З")).toBe("work_order_coded");
        expect(labelKind("НЗ")).toBe("work_order_coded");
    });
});

describe("этикетка 79: Н-з № 21-ПКАМ-00097", () => {
    const words = [
        w("Н-з", 100, 20, 40),
        w("№", 150, 20, 25),
        w("21-ПКАМ-00097", 185, 20, 170),
        w("PTD020085307", 100, 200, 150),
    ];

    it("зона Н/З создаётся, № не обрывает скан", () => {
        const res = detectZones(words, DIMS, {});
        expect(res.found).toContain("work_order_coded");
    });

    it("значение Н/З извлекается целиком", () => {
        const res = detectZones(words, DIMS, {});
        const ex = extractFromZones(words, res.zones);
        expect(ex.work_order_coded).toBe("21-ПКАМ-00097");
    });
});

describe("Н/З с ведущим номером без метки", () => {
    it("02-КОПТ00098 выше таблицы проб становится Н/З", () => {
        const words = [w("02-КОПТ00098", 100, 20, 170), w("KPD534002410", 100, 200, 150)];
        const res = detectZones(words, DIMS, {});
        expect(res.found).toContain("work_order_coded");
    });

    it("pickScalar берёт Н/З с ведущим номером", () => {
        expect(pickScalar("Н-з № 02-КОПТ00098", "order")).toBe("02-КОПТ00098");
    });
});

describe("регресс", () => {
    it("номер пробы не становится Н/З", () => {
        const res = detectZones([w("KBS114012119", 100, 200, 150)], DIMS, {});
        expect(res.found).not.toContain("work_order_coded");
    });
});