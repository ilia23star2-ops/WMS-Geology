/** Обучение на подтверждённых правках (rules-learned, заход 3). Node-окружение: window стаббится. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invalidateLearned, learnFromEdits, learnedMap, loadLearned, mergeLearned, pushLearnedToServer, syncLearnedFromServer } from "./learnedRules";
import { apiClient } from "../api/client";

vi.mock("../api/client", () => ({ apiClient: { get: vi.fn(), post: vi.fn() } }));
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

describe("sync/push через API", () => {
    beforeEach(() => {
        vi.stubGlobal("window", { localStorage: mockStorage() });
        invalidateLearned();
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });
    it("sync берёт применённые пары с сервера", async () => {
        vi.mocked(apiClient.get).mockResolvedValue({ data: { applied: [{ from: "S", to: "5" }] } });
        expect(await syncLearnedFromServer()).toBe(true);
        expect(learnedMap().get("S")).toBe("5");
    });
    it("push отправляет правки и обновляет кэш", async () => {
        vi.mocked(apiClient.post).mockResolvedValue({ data: { learned: 1, applied: [] } });
        vi.mocked(apiClient.get).mockResolvedValue({ data: { applied: [{ from: "S", to: "5" }] } });
        await pushLearnedToServer([{ original: "KBS1S9", clean: "KBS159" }]);
        expect(apiClient.post).toHaveBeenCalled();
        expect(learnedMap().get("S")).toBe("5");
    });
});
