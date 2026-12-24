import { describe, expect, it } from "vitest";
import { normalizeWorkOrder } from "./zoneExtract";

describe("канон Н/З", () => {
    it("хвост кода исследования после цифр отбрасывается", () => {
        expect(normalizeWorkOrder("02-НЕЙВ00006 ДА")).toBe("02-НЕЙВ00006");
    });
    it("буквы-двойники в цифровом хвосте становятся цифрами", () => {
        expect(normalizeWorkOrder("02-КОПТООО98")).toBe("02-КОПТ00098");
    });
    it("известный код участка не теряет последнюю букву-двойник", () => {
        expect(normalizeWorkOrder("02-БЕРЕЗ0007", ["БЕРЕЗ"])).toBe("02-БЕРЕЗ0007");
    });
    it("чистый номер не меняется", () => {
        expect(normalizeWorkOrder("02-НЕЙВ00006")).toBe("02-НЕЙВ00006");
    });
    it("мусор без цифрового хвоста — null", () => {
        expect(normalizeWorkOrder("ДГ участок")).toBeNull();
    });
});