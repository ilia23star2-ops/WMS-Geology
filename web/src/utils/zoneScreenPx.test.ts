import { describe, expect, it } from "vitest";

import { unitsPerScreenPx } from "./zoneScreenPx";

describe("unitsPerScreenPx", () => {
    it("учитывает вписывание: оригинал 3000 px во вьюпорте 600 px даёт 5 единиц на пиксель", () => {
        expect(unitsPerScreenPx(3000, 600, 1)).toBe(5);
    });

    it("зум уменьшает единицы на пиксель пропорционально", () => {
        expect(unitsPerScreenPx(3000, 600, 2)).toBe(2.5);
    });

    it("при нулевом вписанном размере возвращает 1 (защита до замера фото)", () => {
        expect(unitsPerScreenPx(3000, 0, 1)).toBe(1);
    });

    it("при неизвестных размерах оригинала возвращает 1", () => {
        expect(unitsPerScreenPx(0, 600, 1)).toBe(1);
    });
});