import { describe, expect, it } from "vitest";
import { isSampleWordActive } from "./photoActive";

describe("isSampleWordActive", () => {
    it("клик по фото: индекс слова активен", () => {
        expect(isSampleWordActive(12, 12, "NV150701", null)).toBe(true);
    });
    it("выбор из списка: номер активен без индекса", () => {
        expect(isSampleWordActive(12, null, "NV150701", "NV150701")).toBe(true);
    });
    it("чужое слово не активно", () => {
        expect(isSampleWordActive(18, 12, "NV150704", "NV150701")).toBe(false);
    });
    it("ничего не выбрано — не активно", () => {
        expect(isSampleWordActive(5, null, "NV150602", null)).toBe(false);
    });
});