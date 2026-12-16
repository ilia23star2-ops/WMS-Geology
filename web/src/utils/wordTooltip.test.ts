import { describe, expect, it } from "vitest";

import { reasonsSuffix } from "./wordTooltip";

describe("reasonsSuffix", () => {
    it("без причин суффикса нет", () => {
        expect(reasonsSuffix(undefined)).toBe("");
        expect(reasonsSuffix([])).toBe("");
    });

    it("одна причина видна дословно", () => {
        expect(reasonsSuffix(["нет в списке"])).toBe(" · причины: нет в списке");
    });

    it("несколько причин через точку с запятой", () => {
        expect(reasonsSuffix(["нет консенсуса", "повреждение номера"])).toBe(
            " · причины: нет консенсуса; повреждение номера",
        );
    });
});