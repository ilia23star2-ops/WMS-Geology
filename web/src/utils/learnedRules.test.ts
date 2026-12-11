/** Обучение на подтверждённых правках (rules-learned, заход 3). Node-окружение: window стаббится. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invalidateLearned, learnFromEdits, learnedMap, loadLearned, mergeLearned } from "./learnedRules";
import { normalizeToken } from "./ocrSampleAudit";

function mockStorage() {
    const m = new Map<string, string>();
    return {
        getItem: (k: string) => m.get(k) ?? null,
        setItem: (k: string, v: string) => void m.set(k, v),
        removeItem: (k: string) => void m.delete(k),
        clear: () => m.clear(),
    };
}

describe("learnedRules", () => {
    beforeEach(() => {
        vi.stubGlobal("window", { localStorage: mockStorage() });
        invalidateLearned();
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("пары буква→цифра из правок той же длины", () => {
        const pairs = learnFromEdits([{ original: "KBS1140121S9", clean: "KBS114012159" }]);
        expect(pairs).toEqual([{ from: "S", to: "5", count: 1 }]);
    });
    it("разная длина и не-цифровая цель игнорируются", () => {
        expect(learnFromEdits([{ original: "KBS1", clean: "KBS12" }])).toEqual([]);
        expect(learnFromEdits([{ original: "KBSX", clean: "KBSY" }])).toEqual([]);
    });
    it("порог count>=2: одна правка не применяется", () => {
        mergeLearned(learnFromEdits([{ original: "KBS1S9", clean: "KBS159" }]));
        expect(loadLearned().size).toBe(0);
    });
    it("две правки одной пары → применяется", () => {
        mergeLearned(learnFromEdits([{ original: "KBS1S9", clean: "KBS159" }]));
        mergeLearned(learnFromEdits([{ original: "KBS2S8", clean: "KBS258" }]));
        expect(loadLearned().get("S")).toBe("5");
    });
    it("битое хранилище → пусто", () => {
        window.localStorage.setItem("wms-ocr-learned", "{oops");
        expect(loadLearned().size).toBe(0);
    });

    it("learnedMap кэширует выученную пару", () => {
        mergeLearned([{ from: "S", to: "5", count: 2 }]);
        expect(learnedMap().get("S")).toBe("5");
    });
    it("normalizeToken применяет выученную пару в хвосте", () => {
        mergeLearned([{ from: "S", to: "5", count: 2 }]);
        expect(normalizeToken("KBS1140121S9", ["KBS"])).toBe("KBS114012159");
    });
});
