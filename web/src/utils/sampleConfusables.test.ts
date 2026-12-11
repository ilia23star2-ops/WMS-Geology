/** Расширенные двойники + выравнивание префикса (rules-learned, заход 1). */
import { describe, expect, it } from "vitest";
import { alignPrefix, normalizeSampleTail } from "./sampleConfusables";

describe("normalizeSampleTail", () => {
    it("O → 0 в хвосте", () => {
        expect(normalizeSampleTail("1140121O9")).toBe("114012109");
    });
    it("S → 5 и B → 8 в хвосте", () => {
        expect(normalizeSampleTail("1140121S9")).toBe("114012159");
        expect(normalizeSampleTail("1140121B9")).toBe("114012189");
    });
    it("цифры и разделители не трогаются", () => {
        expect(normalizeSampleTail("114012119")).toBe("114012119");
        expect(normalizeSampleTail("114-012")).toBe("114-012");
    });
});

describe("alignPrefix", () => {
    it("голова близка к префиксу участка → выравниваем", () => {
        expect(alignPrefix("KES114012119", ["KBS"])).toBe("KBS114012119");
    });
    it("известный префикс не меняется", () => {
        expect(alignPrefix("KBS114012119", ["KBS"])).toBe("KBS114012119");
    });
    it("далёкая голова и пустой справочник не меняются", () => {
        expect(alignPrefix("QQQ114012119", ["KBS"])).toBe("QQQ114012119");
        expect(alignPrefix("KES114012119", [])).toBe("KES114012119");
    });
});