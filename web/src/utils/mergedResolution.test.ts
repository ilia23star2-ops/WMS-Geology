/** Разрешение склейки: однозначно vs пропуски/разные скважины (заход 3). */
import { describe, expect, it } from "vitest";
import { inferMergedSeqs, mergedOrientation } from "./mergedResolution";

const V = [[100, 300], [700, 300], [700, 504], [100, 504]]; // h=204
const H = [[100, 300], [1400, 300], [1400, 396], [100, 396]]; // w=1300
const N = (seq: number, middle = "114012") => ({ prefix: "KBS", middle, seq });

describe("mergedOrientation", () => {
    it("двойная высота = вертикальная", () => {
        expect(mergedOrientation(V, 96, 600)).toBe("vertical");
    });
    it("двойная ширина = горизонтальная (через колонки)", () => {
        expect(mergedOrientation(H, 96, 600)).toBe("horizontal");
    });
});

describe("inferMergedSeqs", () => {
    it("последовательные соседи → уверены (133/136 → 134,135)", () => {
        const r = inferMergedSeqs({ above: N(133), below: N(136), expected: 2, orientation: "vertical" });
        expect(r.confident).toBe(true);
        expect(r.seqs).toEqual([134, 135]);
    });
    it("пропуски на этикетке (7…14, ожидает 2) → не уверены", () => {
        const r = inferMergedSeqs({ above: N(7), below: N(14), expected: 2, orientation: "vertical" });
        expect(r.confident).toBe(false);
    });
    it("разные скважины → не уверены", () => {
        const r = inferMergedSeqs({ above: N(133), below: N(136, "114013"), expected: 2, orientation: "vertical" });
        expect(r.confident).toBe(false);
    });
    it("горизонтальная склейка → не уверены", () => {
        const r = inferMergedSeqs({ above: N(133), below: N(136), expected: 2, orientation: "horizontal" });
        expect(r.confident).toBe(false);
    });
});