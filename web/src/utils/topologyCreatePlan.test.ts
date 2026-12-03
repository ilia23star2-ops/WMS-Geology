import { describe, expect, it } from "vitest";
import { buildCreatePlan, childAddress, tierLetter } from "./topologyCreatePlan";

describe("topologyCreatePlan", () => {
    it("rack 1x2x2: ячейки под каждым ярусом", () => {
        const p = buildCreatePlan("rack", { sections: 1, tiers: 2, cells: 2 });
        expect(p.length).toBe(7);
        expect(p[2]).toEqual({ kind: "cell", code: "1", parentStep: 1 });
        expect(p[4].code).toBe("B");
        expect(p[5].parentStep).toBe(4);
    });
    it("section: ярусы буквами", () => {
        const p = buildCreatePlan("section", { tiers: 4 });
        expect(p.map((s) => s.code)).toEqual(["A", "B", "C", "D"]);
    });
    it("childAddress: префикс + код", () => {
        expect(childAddress("B4 / 1 / 1 / A", "2")).toBe("B4 / 1 / 1 / A / 2");
        expect(childAddress("", "1")).toBe("1");
    });
    it("tierLetter: A…D", () => {
        expect(tierLetter(0)).toBe("A");
        expect(tierLetter(3)).toBe("D");
    });
});
