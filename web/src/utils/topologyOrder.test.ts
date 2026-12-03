import { describe, expect, it } from "vitest";
import { sortCatalog, sortTiers } from "./topologyOrder";

describe("topologyOrder", () => {
    it("числовые коды по числу", () => {
        const codes = ["1", "10", "11", "12", "2", "3"].map((code) => ({ code }));
        expect(sortCatalog(codes).map((x) => x.code)).toEqual(["1", "2", "3", "10", "11", "12"]);
    });
    it("буквенные коды по алфавиту", () => {
        const codes = ["D", "B", "A", "C"].map((code) => ({ code }));
        expect(sortCatalog(codes).map((x) => x.code)).toEqual(["A", "B", "C", "D"]);
    });
    it("ярусы по коду A–D, null-уровни не ломают порядок", () => {
        const t = [
            { code: "B", level_number: null },
            { code: "C", level_number: 3 },
            { code: "A", level_number: null },
            { code: "D", level_number: 4 },
        ];
        expect(sortTiers(t).map((x) => x.code)).toEqual(["A", "B", "C", "D"]);
    });
    it("код важнее противоречивого уровня", () => {
        const t = [
            { code: "B", level_number: 1 },
            { code: "A", level_number: 4 },
        ];
        expect(sortTiers(t).map((x) => x.code)).toEqual(["A", "B"]);
    });
});
