/** Скважина (middle) только цифры (ocr-errors-ui, заход 2). */
import { describe, expect, it } from "vitest";
import { parseSampleInput } from "./parseSampleInput";

const OPTS = {
    laboratoryPrefixes: [],
    siteMatchPatterns: ["KBS"],
    hasIncomingWorkOrder: false,
};

describe("parseSampleInput: middle только цифры", () => {
    it("буква в середине → не ok", () => {
        const res = parseSampleInput("KBST7612130", OPTS);
        expect(res.ok).toBe(false);
    });
    it("чистый номер → ok, middle цифры", () => {
        const res = parseSampleInput("KBS114012136", OPTS);
        expect(res.ok).toBe(true);
        if (res.ok) expect(res.value.middle).toBe("114012");
    });
    it("диапазон с буквой в середине → не ok", () => {
        const res = parseSampleInput("KBS11T01212-125", OPTS);
        expect(res.ok).toBe(false);
    });
});