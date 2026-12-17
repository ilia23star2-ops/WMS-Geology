/** Анализатор на строках канонизатора: бейджи, пустышки, склейки, связка. */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import type { AuditContext, AuditRange } from "./ocrSampleAudit";
import { analyzeSamples } from "./sampleAnalyzer";

function w(text: string, x: number, y: number, wid: number, hei: number, conf = 0.9): OcrWord {
    return { text, confidence: conf, bbox: [[x, y], [x + wid, y], [x + wid, y + hei], [x, y + hei]] } as OcrWord;
}
function zone(x0: number, x1: number): AuditContext {
    return { zones: [{ type: "sample", bbox: [[x0, 0], [x1, 0], [x1, 1000], [x0, 1000]] }] };
}
const RANGE = (id: string, from: number, to: number): AuditRange => ({
    id, prefix: "KBS", middle: "114012", sequenceFrom: from, sequenceTo: to, sequenceDigits: 3, skippedSeqs: [],
});

describe("analyzeSamples (строки канонизатора)", () => {
    it("нет зон проб → пусто (человек рисует зоны)", () => {
        const res = analyzeSamples([w("KBS114012119", 100, 100, 120, 96)], [], ["KBS"]);
        expect(res.entries).toEqual([]);
        expect(res.counts.photo).toBe(0);
    });
    it("строки зоны → записи с номерами бейджей", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("KBS114012120", 100, 200, 120, 96)],
            [], ["KBS"], zone(50, 350),
        );
        expect(res.entries.map((e) => e.order)).toEqual([1, 2]);
        expect(res.entries[0].number).toBe("KBS114012119");
    });
    it("пустышка «0» исключена из проб и счётчика", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("0", 100, 200, 20, 96)],
            [], ["KBS"], zone(50, 350),
        );
        expect(res.entries.length).toBe(1);
        expect(res.counts.photo).toBe(1);
    });
    it("склейка → две строки, вторая ждёт ввода, счётчик +1", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("KBs4012135", 100, 300, 120, 192)],
            [], ["KBS"], zone(50, 350),
        );
        // высокий bbox = 2 физические строки + отдельная строка = 3 пробы
        expect(res.entries.length).toBe(2);
        expect(res.merged.length).toBe(1);
        expect(res.counts.photo).toBe(3);
    });
    it("связка со списком → covered, missing 0", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96)],
            [RANGE("r1", 119, 119)], ["KBS"], zone(50, 350),
        );
        expect(res.entries[0].rangeId).toBe("r1");
        expect(res.rangeStatus.get("r1")).toBe("covered");
        expect(res.counts.missing).toBe(0);
    });
    it("скаляр шапки в зоне — не проба", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("TST13209", 100, 200, 120, 96)],
            [], ["KBS"], { ...zone(50, 350), scalars: ["TST13209"] },
        );
        expect(res.entries.length).toBe(1);
        expect(res.wordClass.get(1)).toBe("scalar");
    });
});
describe("бейджи непрерывны по пробам", () => {
    it("пустышка между пробами не создаёт пропуск номера", () => {
        const res = analyzeSamples(
            [w("KBS114012119", 100, 100, 120, 96), w("0", 100, 200, 20, 96), w("KBS114012120", 100, 300, 120, 96)],
            [], ["KBS"], zone(50, 350),
        );
        expect(res.entries.map((e) => e.order)).toEqual([1, 2]);
    });
});


describe("авто-фиксы канонизатора доверенные (auto-fix-trusted)", () => {
    it("авто-фикс в списке → ok без причин и без подтверждения", () => {
        const res = analyzeSamples([w("КBS114012119", 100, 100, 120, 96)], [RANGE("r1", 119, 119)], ["KBS"], zone(50, 350));
        expect(res.grades.get(0)).toBe("ok");
        expect(res.errorReasons.get(0)).toEqual([]);
    });
    it("авто-фикс не в списке → проблема «нет в списке», не «исправлено автоматически»,", () => {
        const res = analyzeSamples([w("КBS114012119", 100, 100, 120, 96)], [], ["KBS"], zone(50, 350));
        expect(res.errorReasons.get(0)).toContain("нет в списке");
        expect(res.errorReasons.get(0)).not.toContain("исправлено автоматически — проверь");
    });
});