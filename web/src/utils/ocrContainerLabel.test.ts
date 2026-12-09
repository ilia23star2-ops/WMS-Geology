/** Номер тары №N/M — тара M из N (ocr-autozones-header, заход 2). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { detectZones } from "./zoneAutoDetect";
import { extractFromZones, parseContainerLabel } from "./zoneExtract";

function w(text: string, x: number, y: number, width = 60): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}

const DIMS = { w: 600, h: 400 };

describe("parseContainerLabel: дробь", () => {
    it("№4/2 — тара 2 из 4", () => {
        expect(parseContainerLabel("№4/2").containerNumber).toBe("2");
    });

    it("№3/2 — тара 2 из 3", () => {
        expect(parseContainerLabel("№3/2").containerNumber).toBe("2");
    });

    it("Ящ.1 по-прежнему даёт тип и номер", () => {
        const r = parseContainerLabel("Ящ.1", ["Ящик"]);
        expect(r.containerType).toBe("Ящик");
        expect(r.containerNumber).toBe("1");
    });
});

describe("этикетка 79: №4/2 отдельной строкой", () => {
    const words = [w("№4/2", 100, 20, 70), w("PTD020085307", 100, 200, 150)];

    it("метка со значением внутри сама становится зоной", () => {
        expect(detectZones(words, DIMS, {}).found).toContain("container_number");
    });

    it("номер тары извлекается как 2", () => {
        const res = detectZones(words, DIMS, {});
        expect(extractFromZones(words, res.zones).container_number).toBe("2");
    });
});

describe("защита от порядка слов", () => {
    it("№ перед Н/З не крадёт значение себе", () => {
        const words = [
            w("№", 150, 20, 25),
            w("Н-з", 100, 20, 40),
            w("21-ПКАМ-00097", 185, 20, 170),
            w("PTD020085307", 100, 200, 150),
        ];
        const ex = extractFromZones(words, detectZones(words, DIMS, {}).zones);
        expect(ex.work_order_coded).toBe("21-ПКАМ-00097");
    });
});