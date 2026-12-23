/**
 * Ворота авто-сохранения разметки зон (zones-clear-hang, решение 1.151).
 * Пустой набор уходит на сервер только после явной очистки оператором,
 * никогда — при загрузке задачи.
 */
import { describe, expect, it } from "vitest";

import { shouldAutoSaveZones } from "./zoneAutoSave";

const base = {
    taskId: 125,
    wordCount: 200,
    zoneCount: 4,
    cleared: false,
    catalogsReady: true,
    prefixCount: 3,
};

describe("shouldAutoSaveZones", () => {
    it("обычная разметка сохраняется", () => {
        expect(shouldAutoSaveZones(base)).toBe(true);
    });

    it("без задачи не сохраняем", () => {
        expect(shouldAutoSaveZones({ ...base, taskId: 0 })).toBe(false);
    });

    it("без слов OCR не сохраняем", () => {
        expect(shouldAutoSaveZones({ ...base, wordCount: 0 })).toBe(false);
    });

    it("пока справочники не загружены — не сохраняем", () => {
        expect(shouldAutoSaveZones({ ...base, catalogsReady: false })).toBe(false);
    });

    it("без префиксов лаборатории не сохраняем", () => {
        expect(shouldAutoSaveZones({ ...base, prefixCount: 0 })).toBe(false);
    });

    it("пустая разметка при загрузке задачи на сервер не уходит", () => {
        expect(shouldAutoSaveZones({ ...base, zoneCount: 0 })).toBe(false);
    });

    it("явная очистка сохраняет пустой набор", () => {
        expect(shouldAutoSaveZones({ ...base, zoneCount: 0, cleared: true })).toBe(true);
    });

    it("флаг очистки не мешает обычной разметке", () => {
        expect(shouldAutoSaveZones({ ...base, cleared: true })).toBe(true);
    });
});