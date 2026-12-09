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
    tierSliceTierIds,
    sameTierInSection,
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

describe("tierSliceTierIds", () => {
    const tiers = [
        { id: 1, section: 10, code: "A" },
        { id: 2, section: 10, code: "B" },
        { id: 3, section: 20, code: "B" },
        { id: 4, section: 30, code: "B" },
    ];
    it("отбирает одноимённые ярусы во всех секциях стеллажа", () => {
        expect(tierSliceTierIds(tiers, [10, 20], "B")).toEqual([2, 3]);
    });
    it("игнорирует секции вне стеллажа", () => {
        expect(tierSliceTierIds(tiers, [10], "B")).toEqual([2]);
    });
    it("игнорирует другой код яруса", () => {
        expect(tierSliceTierIds(tiers, [10, 20], "A")).toEqual([1]);
    });
    it("пусто, если такого кода нет", () => {
        expect(tierSliceTierIds(tiers, [10, 20], "D")).toEqual([]);
    });
});

describe("sameTierInSection", () => {
    const tiers = [
        { id: 1, section: 10, code: "A" },
        { id: 2, section: 10, code: "B" },
        { id: 3, section: 20, code: "B" },
    ];
    it("находит одноимённый ярус в целевой секции", () => {
        expect(sameTierInSection(tiers, 20, "B")).toBe(3);
    });
    it("не берёт ярус чужой секции", () => {
        expect(sameTierInSection(tiers, 20, "A")).toBeNull();
    });
    it("null, если секции нет в списке", () => {
        expect(sameTierInSection(tiers, 99, "B")).toBeNull();
    });
    it("null, если кода нет ни в одной секции", () => {
        expect(sameTierInSection(tiers, 10, "D")).toBeNull();
    });
});
