/**
 * Тесты выбора уровня большой схемы (topology-locate-levels).
 */
import { describe, expect, it } from "vitest";
import {
    availableRackLevels,
    clampRackLevel,
    defaultRackLevel,
    sectionPickState,
    tierPickState,
    type RackSelection,
} from "./schemeLevel";

/// Быстрый конструктор выбора.
function sel(rackId: number | null, sectionId: number | null, tierId: number | null): RackSelection {
    return { rackId, sectionId, tierId };
}

describe("defaultRackLevel", () => {
    it("ничего не выбрано — null", () => {
        expect(defaultRackLevel(sel(null, null, null))).toBeNull();
    });
    it("выбран только стеллаж — стеллаж", () => {
        expect(defaultRackLevel(sel(1, null, null))).toBe("rack");
    });
    it("выбрана секция — секция", () => {
        expect(defaultRackLevel(sel(1, 2, null))).toBe("section");
    });
    it("выбран ярус — ярус как самый глубокий", () => {
        expect(defaultRackLevel(sel(1, 2, 3))).toBe("tier");
    });
});

describe("availableRackLevels", () => {
    it("только стеллаж — один уровень", () => {
        expect(availableRackLevels(sel(1, null, null))).toEqual(["rack"]);
    });
    it("стеллаж и секция — два уровня от мелкого к глубокому", () => {
        expect(availableRackLevels(sel(1, 2, null))).toEqual(["rack", "section"]);
    });
    it("выбрано всё — три уровня", () => {
        expect(availableRackLevels(sel(1, 2, 3))).toEqual(["rack", "section", "tier"]);
    });
    it("уровни считаются по наличию id, а не по связности выбора", () => {
        expect(availableRackLevels(sel(null, 2, null))).toEqual(["section"]);
    });
});

describe("clampRackLevel", () => {
    it("запрос null — уровень по умолчанию", () => {
        expect(clampRackLevel(null, sel(1, 2, null))).toBe("section");
    });
    it("запрошен ярус, но выбран только стеллаж — прижатие к стеллажу", () => {
        expect(clampRackLevel("tier", sel(1, null, null))).toBe("rack");
    });
    it("запрошен стеллаж при выбранном ярусе — стеллаж, без повышения", () => {
        expect(clampRackLevel("rack", sel(1, 2, 3))).toBe("rack");
    });
    it("ничего не выбрано — null при любом запросе", () => {
        expect(clampRackLevel("section", sel(null, null, null))).toBeNull();
    });
});
describe("sectionPickState", () => {
    it("клик по секции выбирает её и сбрасывает ярус", () => {
        expect(sectionPickState(7)).toEqual({ sectionId: 7, tierId: null, level: "section" });
    });
    it("уровень после клика по секции — секция", () => {
        expect(sectionPickState(7).level).toBe("section");
    });
});

describe("tierPickState", () => {
    it("клик по ярусу выбирает ярус и его секцию", () => {
        expect(tierPickState(9, 7)).toEqual({ sectionId: 7, tierId: 9, level: "tier" });
    });
    it("уровень после клика по ярусу — ярус", () => {
        expect(tierPickState(9, 7).level).toBe("tier");
    });
});
