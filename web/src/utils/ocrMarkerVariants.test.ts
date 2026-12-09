/** Варианты метки № на реальных этикетках: Jg, Ng, Nё (заход 5). */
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

describe("метка Nё", () => {
    it("Nё3/2 — метка номера тары", () => {
        expect(labelKind("NЁ3/2")).toBe("container_number");
    });

    it("Nё3/2 разбирается как тара 2 из 3", () => {
        expect(parseContainerLabel("Nё3/2").containerNumber).toBe("2");
    });
});

describe("шапка #77 целиком", () => {
    const words = [
        w("Nё3/2", 200, 20, 70),
        w("Н-з J 02-КОПТО0098", 100, 60, 260),
        w("ДГ", 220, 100, 40),
        w("KPD534002410", 150, 220, 150),
    ];

    it("номер тары равен 2", () => {
        const ex = extractFromZones(words, detectZones(words, DIMS, {}).zones);
        expect(ex.container_number).toBe("2");
    });

    it("Н/З извлекается из токена", () => {
        const ex = extractFromZones(words, detectZones(words, DIMS, {}).zones);
        expect(ex.work_order_coded).toBe("02-КОПТ00098");
    });
});

describe("защита занятых токенов", () => {
    it("проба NV150506 не становится номером тары", () => {
        const words = [w("NV150506", 100, 200, 150)];
        expect(detectZones(words, DIMS, {}).found).not.toContain("container_number");
    });
});