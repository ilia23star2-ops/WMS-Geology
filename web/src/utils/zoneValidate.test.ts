import { describe, expect, it } from "vitest";

import type { OcrWord, OcrZone } from "../api/ocr";
import { formatZoneValidation, missingRequiredZones, rectsOverlap, validateZones, zonePresence, zoneRect } from "./zoneValidate";

const word = (text: string, x: number, y: number): OcrWord =>
    ({
        text,
        confidence: 0.9,
        bbox: [[x - 5, y - 5], [x + 5, y - 5], [x + 5, y + 5], [x - 5, y + 5]],
    }) as OcrWord;

const zone = (type: OcrZone["type"], bbox: number[][]): OcrZone => ({
    type,
    bbox,
    source: "manual",
});

const box = (x1: number, y1: number, x2: number, y2: number): number[][] => [
    [x1, y1], [x2, y1], [x2, y2], [x1, y2],
];

describe("zoneRect / rectsOverlap", () => {
    it("вырожденный bbox даёт null", () => {
        expect(zoneRect([[0, 0], [5, 5]])).toBeNull();
        expect(zoneRect([])).toBeNull();
    });

    it("касание краями не пересечение", () => {
        const a = zoneRect(box(0, 0, 10, 10))!;
        const b = zoneRect(box(10, 0, 20, 10))!;
        expect(rectsOverlap(a, b)).toBe(false);
    });

    it("вложенные зоны пересекаются", () => {
        const a = zoneRect(box(0, 0, 100, 100))!;
        const b = zoneRect(box(10, 10, 20, 20))!;
        expect(rectsOverlap(a, b)).toBe(true);
    });
});

describe("validateZones", () => {
    it("слово внутри зоны не считается потерянным", () => {
        const v = validateZones([word("PNS1", 50, 50)], [zone("sample", box(0, 0, 100, 100))]);
        expect(v.outside).toEqual([]);
        expect(v.empty).toEqual([]);
        expect(v.overlaps).toEqual([]);
    });

    it("слово вне всех зон попадает в outside", () => {
        const v = validateZones([word("2026год", 500, 50)], [zone("sample", box(0, 0, 100, 100))]);
        expect(v.outside).toEqual([0]);
    });

    it("без зон все слова вне", () => {
        const v = validateZones([word("a", 1, 1), word("b", 2, 2)], []);
        expect(v.outside).toEqual([0, 1]);
    });

    it("пустая зона попадает в empty", () => {
        const v = validateZones([word("a", 50, 50)], [
            zone("sample", box(0, 0, 100, 100)),
            zone("container_number", box(200, 200, 300, 300)),
        ]);
        expect(v.empty).toEqual([1]);
    });

    it("пересекающаяся пара зон попадает в overlaps", () => {
        const v = validateZones([], [
            zone("sample", box(0, 0, 100, 100)),
            zone("site", box(50, 50, 150, 150)),
        ]);
        expect(v.overlaps).toEqual([[0, 1]]);
    });

    it("слово покрыто второй зоной — не потеряно", () => {
        const v = validateZones([word("x", 150, 50)], [
            zone("sample", box(0, 0, 100, 100)),
            zone("site", box(100, 0, 200, 100)),
        ]);
        expect(v.outside).toEqual([]);
    });

    it("вырожденная зона пуста и не пересекается", () => {
        const v = validateZones([word("x", 50, 50)], [
            zone("sample", box(0, 0, 100, 100)),
            zone("site", [[0, 0], [5, 5]]),
        ]);
        expect(v.empty).toEqual([1]);
        expect(v.overlaps).toEqual([]);
    });
});

describe("formatZoneValidation", () => {
    it("без проблем null", () => {
        expect(formatZoneValidation({ outside: [], empty: [], overlaps: [] }, [])).toBeNull();
    });
    it("считает слова вне зон и называет пустые зоны и пересечения", () => {
        const s2 = formatZoneValidation({ outside: [0, 1], empty: [1], overlaps: [[0, 2]] }, ["1. Пробы", "2. Номер тары", "3. ТИ"]);
        expect(s2).toContain("слов вне зон: 2");
        expect(s2).toContain("пустые зоны: 2. Номер тары");
        expect(s2).toContain("пересечения: 1–3");
    });
    it("без подписи зоны показывает номер", () => {
        const s3 = formatZoneValidation({ outside: [], empty: [4], overlaps: [] }, []);
        expect(s3).toContain("пустые зоны: 5");
    });
});

describe("validateZones с памятью перечтений", () => {
    it("зона без слов, но с перечтанным значением не пустая", () => {
        const v = validateZones([], [zone("container_number", box(0, 0, 10, 10))], { container_number: "3" });
        expect(v.empty).toEqual([]);
    });
    it("зона без слов и без перечтения пустая", () => {
        const v = validateZones([], [zone("container_number", box(0, 0, 10, 10))], {});
        expect(v.empty).toEqual([0]);
    });
});

describe("zonePresence", () => {
    it("все зоны на месте", () => {
        const z=[{type:"work_order_coded"},{type:"research_type"},{type:"sample"},{type:"container_number"},{type:"site"}];
        expect(zonePresence(z).every((p)=>p.present)).toBe(true);
    });
    it("нет зоны тары — чип отсутствует", () => {
        const p=zonePresence([{type:"sample"}]).find((x)=>x.type==="container_number");
        expect(p?.present).toBe(false);
    });
    it("пустая разметка — все отсутствуют", () => {
        expect(zonePresence([]).every((p)=>!p.present)).toBe(true);
    });
});

describe("zonePresence с найденным участком", () => {
    it("участок есть без рамки, если значение заполнено", () => {
        const p=zonePresence([{type:"sample"}],{siteDerived:true}).find((x)=>x.type==="site");
        expect(p?.present).toBe(true);
    });
});
describe("missingRequiredZones", () => {
    it("всё на месте — пусто", () => {
        expect(missingRequiredZones(zonePresence([{type:"work_order_coded"},{type:"research_type"},{type:"sample"},{type:"container_number"}]))).toEqual([]);
    });
    it("нет тары — она в списке, участок не требуем", () => {
        expect(missingRequiredZones(zonePresence([{type:"sample"}]))).toContain("container_number");
        expect(missingRequiredZones(zonePresence([{type:"sample"}]))).not.toContain("site");
    });
});