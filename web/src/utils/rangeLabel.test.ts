import { describe, expect, it } from "vitest";

import { rangeDisplayLabel, UNPARSED_LABEL } from "./rangeLabel";

describe("rangeDisplayLabel", () => {
    it("одиночный номер → канон из номеров, не сырой токен", () => {
        expect(rangeDisplayLabel(["PNS06501071"], "PNSO6501071")).toBe("PNS06501071");
    });

    it("диапазон → канон первого и последнего через тире", () => {
        expect(rangeDisplayLabel(["PNS06501071", "PNS06501072", "PNS06501073"], "PNSO6501071-073")).toBe(
            "PNS06501071–PNS06501073",
        );
    });

    it("сырая строка без номеров → маркер, сырьё не рисуется как номер (rawinput-source)", () => {
        expect(rangeDisplayLabel([], "PRSO6501077")).toBe(UNPARSED_LABEL);
    });
});