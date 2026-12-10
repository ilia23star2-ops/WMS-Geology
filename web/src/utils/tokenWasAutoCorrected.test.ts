/** Авто-исправленные токены: i→1, кириллица префикса; чистые не флагуются. */
import { describe, expect, it } from "vitest";
import { tokenWasAutoCorrected } from "./ocrRangeHelpers";

describe("tokenWasAutoCorrected", () => {
    it("i вместо 1 в хвосте → true", () => {
        expect(tokenWasAutoCorrected("KBSi14012136")).toBe(true);
    });
    it("кириллица в префиксе → true", () => {
        expect(tokenWasAutoCorrected("KБS114012119")).toBe(true);
    });
    it("чистый токен → false", () => {
        expect(tokenWasAutoCorrected("KBS114012119")).toBe(false);
    });
    it("диапазон без двойников → false", () => {
        expect(tokenWasAutoCorrected("KBS114012119-137")).toBe(false);
    });
});