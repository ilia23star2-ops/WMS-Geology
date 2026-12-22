/**
 * Контракт единой фабрики сырых строк (rawinput-source остаток, 2026-12-22).
 * makeRawRows делегирует makeRawRange; дедуп по канону; id авто-сырых
 * детерминированный, ручных — newRangeId. Чистая логика — покрывается тестами.
 */
import { describe, expect, it } from "vitest";

import { makeRawRange } from "./ocrRangeHelpers";
import { makeRawRows } from "./ocrTokenEdits";

describe("единая фабрика сырых строк", () => {
    it("makeRawRows дедупит двойника против существующего канона", () => {
        expect(makeRawRows(["PRSO6501077"], ["PRS06501077"]).length).toBe(0);
    });

    it("makeRawRows дедупит двойников внутри failed", () => {
        expect(makeRawRows(["PRSO6501077", "PRS06501077"], []).length).toBe(1);
    });

    it("makeRawRows даёт детерминированный id raw-канон", () => {
        expect(makeRawRows(["PRSO6501077"], [])[0].id).toBe("raw-PRS06501077");
    });

    it("makeRawRange уважает переданный id", () => {
        expect(makeRawRange("X", "raw-X").id).toBe("raw-X");
    });

    it("makeRawRange без id генерирует newRangeId", () => {
        expect(makeRawRange("X").id.startsWith("r-")).toBe(true);
    });
});