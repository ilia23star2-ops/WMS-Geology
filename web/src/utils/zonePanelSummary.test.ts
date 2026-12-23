/**
 * Сводка счётчиков панели зон (zones-ui, 2026-12-23).
 * Контракт: порядок «зоны → значения → авто-сохранение → сохраняем → сохранено».
 */
import { describe, expect, it } from "vitest";

import { zonePanelSummary } from "./zonePanelSummary";

const base = { zones: 5, previewCount: 0, dirty: false, saving: false, savedCount: null };

describe("zonePanelSummary", () => {
    it("без зон показывает ноль", () => {
        expect(zonePanelSummary({ ...base, zones: 0 })).toBe("Зон: 0");
    });

    it("добавляет число читаемых значений", () => {
        expect(zonePanelSummary({ ...base, previewCount: 14 })).toBe("Зон: 5 · читается значений: 14");
    });

    it("показывает авто-сохранение", () => {
        expect(zonePanelSummary({ ...base, dirty: true })).toBe("Зон: 5 · авто-сохранение…");
    });

    it("показывает сохранение", () => {
        expect(zonePanelSummary({ ...base, saving: true })).toBe("Зон: 5 · сохраняем…");
    });

    it("ноль сохранённых — тоже значение", () => {
        expect(zonePanelSummary({ ...base, savedCount: 0 })).toBe("Зон: 5 · сохранено: 0");
    });

    it("держит порядок всех частей", () => {
        expect(
            zonePanelSummary({ zones: 5, previewCount: 14, dirty: true, saving: true, savedCount: 5 }),
        ).toBe("Зон: 5 · читается значений: 14 · авто-сохранение… · сохраняем… · сохранено: 5");
    });
});