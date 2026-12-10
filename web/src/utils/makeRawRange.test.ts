/** Raw-строка для непарсящейся правки (analyzer-grading, заход 1). */
import { describe, expect, it } from "vitest";
import { makeRawRange } from "./ocrRangeHelpers";

describe("makeRawRange", () => {
    it("префикс пустой, middle и rawInput = clean-текст", () => {
        const r = makeRawRange("KES11-012123");
        expect(r.prefix).toBe("");
        expect(r.middle).toBe("KES11-012123");
        expect(r.rawInput).toBe("KES11-012123");
    });
    it("один seq, пустые пропуски", () => {
        const r = makeRawRange("X");
        expect(r.allSeqs).toEqual([1]);
        expect(r.skippedSeqs).toEqual([]);
    });
});