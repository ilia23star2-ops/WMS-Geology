/** Реальные токены шапки #79: «Jg4/2», «Н-з Ng 21-ПКАМ-00097» одним словом. */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { detectZones, labelKind } from "./zoneAutoDetect";
import { extractFromZones, parseContainerLabel } from "./zoneExtract";

function w(text: string, x: number, y: number, width = 120): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}

const DIMS = { w: 600, h: 500 };

describe("OCR-варианты метки номера", () => {
    it("Jg4/2 — метка номера тары", () => {
        expect(labelKind("JG4/2")).toBe("container_number");
    });

    it("Ng п/п и Ng пробы — заголовки, не метки", () => {
        expect(labelKind("NGП/П")).toBeNull();
        expect(labelKind("NGПРОБЫ")).toBeNull();
    });

    it("Jg4/2 разбирается как тара 2 из 4", () => {
        expect(parseContainerLabel("Jg4/2").containerNumber).toBe("2");
    });
});

describe("шапка #79 целиком", () => {
    const words = [
        w("Jg4/2", 200, 20, 70),
        w("Н-з Ng 21-ПКАМ-00097", 100, 60, 260),
        w("ДГ", 220, 100, 40),
        w("Участок Петрокаменский", 150, 140, 220),
        w("PTDO2O085307", 150, 220, 150),
    ];

    it("зоны Н/З и номера тары создаются", () => {
        const found = detectZones(words, DIMS, {}).found;
        expect(found).toContain("work_order_coded");
        expect(found).toContain("container_number");
    });

    it("Н/З извлекается из токена целиком", () => {
        const ex = extractFromZones(words, detectZones(words, DIMS, {}).zones);
        expect(ex.work_order_coded).toBe("21-ПКАМ-00097");
    });

    it("номер тары равен 2", () => {
        const ex = extractFromZones(words, detectZones(words, DIMS, {}).zones);
        expect(ex.container_number).toBe("2");
    });
});