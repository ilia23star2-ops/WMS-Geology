/** Позиционный консенсус (analyzer-consensus, заход 1) — пример пользователя. */
import { describe, expect, it } from "vitest";
import { analyzeConsensus } from "./sampleConsensus";

const T = (text: string, confidence: number) => ({ text, confidence });
const TOKENS = [
    T("KBS114012119", 0.93),
    T("KES11-012122", 0.61),
    T("KBE11-012123", 0.55),
    T("RESF[01212", 0.38),
    T("XESF012125", 0.42),
    T("KBS114012133", 0.72),
    T("KBS114012140", 0.95),
    T("KBS114012141", 0.94),
];

describe("analyzeConsensus", () => {
    const res = analyzeConsensus(TOKENS, ["KBS"]);
    it("группа KBS: консенсус скважины без хвоста-номера", () => {
        expect(res[0].consensus).toBe("KBS114012");
    });
    it("отклонения: чистые 0, префикс+дефис 2", () => {
        expect([0, 1, 2, 5, 6, 7].map((i) => res[i].deviations)).toEqual([0, 2, 2, 0, 0, 0]);
    });
    it("мусорные одиночные группы: консенсуса нет, отклонений много", () => {
        expect(res[3].consensus).toBeNull();
        expect(res[4].consensus).toBeNull();
        expect(res[3].deviations).toBeGreaterThan(2);
        expect(res[4].deviations).toBeGreaterThan(2);
    });
    it("низкая уверенность помечается", () => {
        expect(res[3].lowConf).toBe(true);
        expect(res[4].lowConf).toBe(true);
        expect(res[0].lowConf).toBe(false);
    });
    it("различия только в номере (хвост) не дают отклонений", () => {
        const r = analyzeConsensus([T("KBS114012119", 0.9), T("KBS114012222", 0.9)], ["KBS"]);
        expect(r[0].deviations).toBe(0);
        expect(r[1].deviations).toBe(0);
    });
    it("одиночная группа не валидируется", () => {
        const r = analyzeConsensus([T("KBS114012119", 0.9)], ["KBS"]);
        expect(r[0].consensus).toBeNull();
    });

    it("уверенный консенсус предлагает правку, хвост сохраняется", () => {
        expect(res[1].proposed).toBe("KBS114012122");
        expect(res[2].proposed).toBe("KBS114012123");
    });
    it("длина вне моды внутри группы помечается", () => {
        const r = analyzeConsensus([T("KBS114012119", 0.9), T("KBS114012140", 0.9), T("KBS11401214", 0.9)], ["KBS"]);
        expect(r[0].lengthOutlier).toBe(false);
        expect(r[2].lengthOutlier).toBe(true);
    });
    it("нарастание: пропуски ок, убывание — аномалия", () => {
        const r = analyzeConsensus([T("KBS114012119", 0.9), T("KBS114012140", 0.9), T("KBS114012133", 0.9)], ["KBS"]);
        expect(r[0].seqAnomaly).toBe(false);
        expect(r[1].seqAnomaly).toBe(false);
        expect(r[2].seqAnomaly).toBe(true);
    });
});
