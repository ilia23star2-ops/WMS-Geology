import { describe, expect, it } from "vitest";

import { compactList } from "./zoneNotice";

describe("compactList", () => {
    it("короткий список без изменений", () => {
        expect(compactList(["a", "b"])).toBe("a, b");
    });

    it("длинный список сворачивается со счётчиком остатка", () => {
        const items = Array.from({ length: 30 }, (_, i) => "N" + i);
        const s = compactList(items);
        expect(s).toContain("N0, N1, N2");
        expect(s).toContain("… ещё 27");
        expect(s).not.toContain("N29");
    });

    it("пустой список даёт пустую строку", () => {
        expect(compactList([])).toBe("");
    });
});