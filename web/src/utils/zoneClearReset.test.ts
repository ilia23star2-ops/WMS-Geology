/**
 * Очистка обнуляет все непустые поля шапки (zones-clear-hang, решение А).
 */
import { describe, expect, it } from "vitest";

import { fieldsToClear } from "./zoneClearReset";

describe("fieldsToClear", () => {
    it("непустое поле обнуляется", () => {
        expect(fieldsToClear({ site: "KPD — Коптеловская" })).toEqual(["site"]);
    });

    it("пустое поле не попадает", () => {
        expect(fieldsToClear({ site: "" })).toEqual([]);
    });

    it("ручное значение тоже обнуляется (решение А)", () => {
        expect(fieldsToClear({ site: "Моё значение" })).toEqual(["site"]);
    });

    it("все непустые поля в порядке ключей", () => {
        expect(fieldsToClear({ site: "A", research_type: "", container_number: "3" }))
            .toEqual(["site", "container_number"]);
    });

    it("пробельное значение считается непустым", () => {
        expect(fieldsToClear({ site: " " })).toEqual(["site"]);
    });

    it("пустой объект даёт пустой список", () => {
        expect(fieldsToClear({})).toEqual([]);
    });
});