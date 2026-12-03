import { describe, expect, it } from "vitest";
import { nextStackLevels } from "./stackLevels";

describe("nextStackLevels", () => {
    it("пустая стопка — уровни с 1", () => {
        expect(nextStackLevels(0, 3)).toEqual([1, 2, 3]);
    });
    it("поверх существующих — лесенка", () => {
        expect(nextStackLevels(2, 2)).toEqual([3, 4]);
    });
    it("ноль тар — пусто", () => {
        expect(nextStackLevels(5, 0)).toEqual([]);
    });
});
