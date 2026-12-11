/** Lossless-канон токена (photo-canon, заход 2). */
import { describe, expect, it } from "vitest";
import { canonTokenLossless } from "./sampleCanonicalizer";

describe("canonTokenLossless", () => {
    it("кириллица→латиница и верхний регистр", () => {
        expect(canonTokenLossless("KБS114012119")).toBe("KBS114012119");
        expect(canonTokenLossless("КБЭ11-012123")).toBe("KBE11-012123");
    });
    it("пробелы удаляются", () => {
        expect(canonTokenLossless("KBS 114 012")).toBe("KBS114012");
    });
    it("разделители и цифры НЕ трогаются (lossless)", () => {
        expect(canonTokenLossless("KES11-012122")).toBe("KES11-012122");
        expect(canonTokenLossless("RESf[01212")).toBe("RESF[01212");
    });
});