import { describe, expect, it } from "vitest";

import type { OcrZone, OcrZoneType } from "../api/ocr";

import { mergeMissingZones } from "./zoneAutofill";

const z = (type: OcrZoneType, x: number): OcrZone => ({
    type,
    bbox: [[x, 0], [x + 1, 0], [x + 1, 1], [x, 1]],
    source: "manual",
});

describe("mergeMissingZones", () => {
    it("добавляет все найденные зоны отсутствующего основного типа, ручные оставляет первыми", () => {
        const saved = [z("work_order_coded", 0)];
        const detected = [z("work_order_coded", 0), z("research_type", 30), z("sample", 10), z("sample", 20)];
        const r = mergeMissingZones(saved, detected);
        expect(r.addedTypes).toEqual(["research_type", "sample"]);
        expect(r.merged).toHaveLength(4);
        expect(r.merged[0]).toEqual(saved[0]);
    });

    it("ничего не добавляет, когда основные типы уже размечены", () => {
        const saved = [z("work_order_coded", 0), z("research_type", 1), z("sample", 2), z("container_number", 3)];
        const r = mergeMissingZones(saved, [z("sample", 9)]);
        expect(r.addedTypes).toEqual([]);
        expect(r.merged).toEqual(saved);
    });

    it("игнорирует отсутствующие не-основные типы", () => {
        const r = mergeMissingZones([], [z("site", 5)]);
        expect(r.addedTypes).toEqual([]);
        expect(r.merged).toEqual([]);
    });

    it("не добавляет тип, для которого детект не нашёл рамки", () => {
        const r = mergeMissingZones([z("sample", 1)], [z("sample", 1)]);
        expect(r.addedTypes).toEqual([]);
        expect(r.merged).toHaveLength(1);
    });
});