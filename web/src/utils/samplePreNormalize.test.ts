/** Пред-подготовка: lossless-нормализация сырых токенов (заход 2). */
import { describe, expect, it } from "vitest";
import { preNormalize } from "./samplePreNormalize";

const P = ["KBS", "KPD"];

describe("preNormalize", () => {
    it("пробелы и регистр", () => {
        const r = preNormalize(" kb s 114012119 ", P);
        expect(r.clean).toBe("KBS114012119");
        expect(r.raw).toBe(" kb s 114012119 ");
        expect(r.changes).toContain("remove-spaces");
        expect(r.changes).toContain("upper");
    });
    it("обрамляющий мусор снимается", () => {
        expect(preNormalize("[KPD534002309", P).clean).toBe("KPD534002309");
    });
    it("хвостовая пунктуация снимается", () => {
        expect(preNormalize("KBS114012119.", P).clean).toBe("KBS114012119");
    });
    it("двойники цифр в хвосте", () => {
        expect(preNormalize("KBSi14012136", P).clean).toBe("KBS114012136");
        expect(preNormalize("KPD5З40О2303", P).clean).toBe("KPD534002303");
    });
    it("кириллица в префиксе только по справочнику", () => {
        expect(preNormalize("KБS114012119", P).clean).toBe("KBS114012119");
        expect(preNormalize("KБS114012119", []).clean).toBe("KБS114012119");
    });
    it("дефис между цифрами сохраняется", () => {
        expect(preNormalize("KBS114012119-137", P).clean).toBe("KBS114012119-137");
    });
    it("raw всегда равен оригиналу", () => {
        const input = "  [KБS 114012119]. ";
        expect(preNormalize(input, P).raw).toBe(input);
    });
});