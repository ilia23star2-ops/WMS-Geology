import { describe, expect, it } from "vitest";
import { sortRangeGroups } from "./rangeSort";
import type { RangeEntry } from "../components/ocr/RangesTable";

const row = (id: string, seq: number, well: string): RangeEntry => ({
    id, rawInput: "KPD534002" + seq, prefix: "KPD", middle: "534002",
    sequenceFrom: seq, sequenceTo: seq, sequenceDigits: 3,
    allSeqs: [seq], skippedSeqs: [], selectedSeqs: [], wellName: well,
});
const codes = (r: RangeEntry) => r.allSeqs.map((s) => r.prefix + r.middle + String(s).padStart(r.sequenceDigits, "0"));

describe("sortRangeGroups", () => {
    const a = row("a", 410, "534002");
    const b = row("b", 201, "534002");
    const order = new Map([[codes(a)[0], 1], [codes(b)[0], 2]]);
    const nums = new Map([["a", codes(a)], ["b", codes(b)]]);

    it("badge: порядок кружков фото, а не кода", () => {
        const out = sortRangeGroups([["534002", [b, a]]], "badge", order, nums);
        expect(out[0][1].map((r) => r.id)).toEqual(["a", "b"]);
    });
    it("tail3: числовой хвост номера", () => {
        const out = sortRangeGroups([["534002", [a, b]]], "tail3", order, nums);
        expect(out[0][1].map((r) => r.id)).toEqual(["b", "a"]);
    });
    it("well: группы по алфавиту, без скважины последняя", () => {
        const out = sortRangeGroups([["__none__", [a]], ["100", [b]]], "well", order, nums);
        expect(out.map((g) => g[0])).toEqual(["100", "__none__"]);
    });
    it("строки без номера кружка — в конец", () => {
        const c = row("c", 999, "534002");
        const out = sortRangeGroups([["534002", [c, b, a]]], "badge", order, new Map([["a", codes(a)], ["b", codes(b)], ["c", codes(c)]]));
        expect(out[0][1].map((r) => r.id)).toEqual(["a", "b", "c"]);
    });
    it("desc: реверс порядка, без номера всё равно в конце", () => {
        const c = row("c", 999, "534002");
        const out = sortRangeGroups([["534002", [a, b, c]]], "badge", order, new Map([["a", codes(a)], ["b", codes(b)], ["c", codes(c)]]), "desc");
        expect(out[0][1].map((r) => r.id)).toEqual(["b", "a", "c"]);
    });
});