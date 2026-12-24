import { describe, expect, it } from "vitest";
import { rangeBadgeLabel } from "./rangeLabel";

describe("rangeBadgeLabel", () => {
    it("нет номеров кружков — прочерк", () => {
        expect(rangeBadgeLabel([])).toBe("—");
    });
    it("одиночная проба — её номер кружка", () => {
        expect(rangeBadgeLabel([5])).toBe("5");
    });
    it("диапазон — первый–последний кружок", () => {
        expect(rangeBadgeLabel([1, 2, 3, 4, 5, 6])).toBe("1–6");
    });
    it("неупорядоченные номера — min–max", () => {
        expect(rangeBadgeLabel([6, 1, 3])).toBe("1–6");
    });
});