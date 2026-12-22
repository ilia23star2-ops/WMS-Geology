/**
 * Приоритет применения: выученное правило старше статической таблицы двойников
 * (apply-order, 2026-12-22). Среда тестов — node, поэтому правило посевается
 * моком модуля learnedRules, а не через localStorage.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("./learnedRules", () => ({
    learnedMap: () => new Map([["S", "8"], ["C", "0"]]),
}));

import { normalizeToken } from "./ocrSampleAudit";

describe("apply-order: выученное старше статики", () => {
    it("выученное S→8 перекрывает статическое S→5", () => {
        expect(normalizeToken("PNS0650107S", ["PNS"])).toBe("PNS06501078");
    });

    it("статика работает там, где выученного правила нет", () => {
        expect(normalizeToken("PNS0650107O", ["PNS"])).toBe("PNS06501070");
    });

    it("правило для буквы вне таблицы продолжает работать", () => {
        expect(normalizeToken("PNS0650107C", ["PNS"])).toBe("PNS06501070");
    });
});