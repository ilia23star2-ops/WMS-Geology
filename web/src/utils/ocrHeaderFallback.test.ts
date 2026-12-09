/** Запасные пути шапки: тип из скобок Н/З, участок из префикса проб (заход 2). */
import { describe, expect, it } from "vitest";
import { researchFromParen, siteFromSamplePrefix } from "./zoneAutoDetect";

const TYPES = [
    { code: "ДА", name: "ДА" },
    { code: "ГД", name: "ГД" },
    { code: "АД", name: "АД" },
];
const SITES = [
    { code: "KBS", name: "Крутобережный" },
    { code: "PTD", name: "Петрокаменский" },
];

describe("researchFromParen", () => {
    it("ДА в скобках внутри Н/З находится", () => {
        expect(researchFromParen("24-КРУТ 00740 (ДА)", TYPES)).toBe("ДА");
    });

    it("перестановка в скобках тоже находится", () => {
        expect(researchFromParen("24-КРУТ 00740 (ДГ)", TYPES)).toBe("ГД");
    });

    it("без скобок типа нет", () => {
        expect(researchFromParen("21-ПКАМ-00097", TYPES)).toBeNull();
    });
});

describe("siteFromSamplePrefix", () => {
    it("префикс KBS даёт участок KBS", () => {
        expect(siteFromSamplePrefix(["KBS114012119", "KBS114012140"], SITES)).toBe("KBS");
    });

    it("неизвестный префикс не угадывается", () => {
        expect(siteFromSamplePrefix(["XXX114012119"], SITES)).toBeNull();
    });

    it("пустой список проб безопасен", () => {
        expect(siteFromSamplePrefix([], SITES)).toBeNull();
    });
});