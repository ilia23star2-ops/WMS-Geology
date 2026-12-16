import { describe, expect, it } from "vitest";

import type { OcrWord, OcrZone } from "../api/ocr";
import { rectsOverlap, validateZones, zoneRect } from "./zoneValidate";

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