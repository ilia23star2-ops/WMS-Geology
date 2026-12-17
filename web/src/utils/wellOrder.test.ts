import { describe, expect, it } from "vitest";

import { rangeOrderKey } from "./wellOrder";

const r = (over: Partial<Parameters<typeof rangeOrderKey>[0]> = {}) => ({
    prefix: "PNS",
    middle: "06501",
    sequenceFrom: 77,
    sequenceDigits: 3,
    rawInput: "PNSO6501077",
    ...over,
});

describe("rangeOrderKey", () => {
    it("разобранная строка → канон из полей, не сырой rawInput", () => {
        expect(rangeOrderKey(r())).toBe("PNS06501077");
    });

    it("порядок по sequence: 077 между 076 и 078", () => {
        const keys = [r({ sequenceFrom: 78 }), r({ sequenceFrom: 76 }), r()].map(rangeOrderKey);
        expect([...keys].sort((a, b) => a.localeCompare(b, "ru", { numeric: true }))).toEqual([
            "PNS06501076",
            "PNS06501077",
            "PNS06501078",
        ]);
    });

    it("сырая строка без префикса → rawInput", () => {
        expect(rangeOrderKey(r({ prefix: "", rawInput: "PRSO6501077" }))).toBe("PRSO6501077");
    });
});