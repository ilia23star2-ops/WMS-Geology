/**
 * Тесты выбора уровня схемы зоны (topology-locate-levels-zones).
 */
import { describe, expect, it } from "vitest";
import {
    availableZoneLevels,
    clampZoneLevel,
    defaultZoneLevel,
    placePickState,
    rowPickState,
    type ZoneSelection,
} from "./zoneViewLevel";

/// Быстрый конструктор выбора.
function sel(zoneId: number | null, rowId: number | null, placeId: number | null): ZoneSelection {
    return { zoneId, rowId, placeId };
}

describe("defaultZoneLevel", () => {
    it("ничего не выбрано — null", () => {
        expect(defaultZoneLevel(sel(null, null, null))).toBeNull();
    });
    it("выбрана только зона — зона", () => {
        expect(defaultZoneLevel(sel(1, null, null))).toBe("zone");
    });
    it("выбран ряд — ряд", () => {
        expect(defaultZoneLevel(sel(1, 2, null))).toBe("row");
    });
    it("выбрана стопка — стопка как самый глубокий", () => {
        expect(defaultZoneLevel(sel(1, 2, 3))).toBe("place");
    });
});

describe("availableZoneLevels", () => {
    it("только зона — один уровень", () => {
        expect(availableZoneLevels(sel(1, null, null))).toEqual(["zone"]);
    });
    it("зона и ряд — два уровня от мелкого к глубокому", () => {
        expect(availableZoneLevels(sel(1, 2, null))).toEqual(["zone", "row"]);
    });
    it("выбрано всё — три уровня", () => {
        expect(availableZoneLevels(sel(1, 2, 3))).toEqual(["zone", "row", "place"]);
    });
});

describe("clampZoneLevel", () => {
    it("запрос null — уровень по умолчанию", () => {
        expect(clampZoneLevel(null, sel(1, 2, null))).toBe("row");
    });
    it("запрошена стопка, но выбран только ряд — прижатие к ряду", () => {
        expect(clampZoneLevel("place", sel(1, 2, null))).toBe("row");
    });
    it("запрошена зона при выбранной стопке — зона, без повышения", () => {
        expect(clampZoneLevel("zone", sel(1, 2, 3))).toBe("zone");
    });
    it("ничего не выбрано — null при любом запросе", () => {
        expect(clampZoneLevel("row", sel(null, null, null))).toBeNull();
    });
});

describe("переходы по клику", () => {
    it("клик по ряду выбирает ряд и сбрасывает стопку", () => {
        expect(rowPickState(7)).toEqual({ rowId: 7, placeId: null, level: "row" });
    });
    it("клик по стопке выбирает стопку и её ряд", () => {
        expect(placePickState(9, 7)).toEqual({ rowId: 7, placeId: 9, level: "place" });
    });
});