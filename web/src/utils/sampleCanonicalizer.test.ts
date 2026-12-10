/** Канонизатор строк: зоны, один bbox+бейдж, склейка=2, колонки, пустышки остаются. */
import { describe, expect, it } from "vitest";
import type { OcrWord, OcrZone } from "../api/ocr";
import { canonicalizeRows } from "./sampleCanonicalizer";

function w(text: string, x: number, y: number, wid: number, hei: number, conf = 0.9): OcrWord {
    return { text, confidence: conf, bbox: [[x, y], [x + wid, y], [x + wid, y + hei], [x, y + hei]] } as OcrWord;
}
function zone(x0: number, x1: number): OcrZone {
    return { type: "sample", bbox: [[x0, 0], [x1, 0], [x1, 1000], [x0, 1000]] } as OcrZone;
}

describe("canonicalizeRows", () => {
    it("нет зон проб → пусто", () => {
        expect(canonicalizeRows([w("KBS114012119", 100, 100, 120, 96)], [], ["KBS"]).rows).toEqual([]);
    });
    it("два слова одной строки → один bbox и один бейдж", () => {
        const r = canonicalizeRows(
            [w("KBS", 100, 100, 60, 96), w("114012119", 170, 100, 120, 96)],
            [zone(50, 350)], ["KBS"],
        );
        expect(r.rows.length).toBe(1);
        expect(r.rows[0].clean).toBe("KBS114012119");
        expect(r.rows[0].badge).toBe(1);
    });
    it("склейка (высокий bbox) → две строки, текст у первой", () => {
        const r = canonicalizeRows(
            [w("KBS114012119", 100, 100, 120, 96), w("KBs4012135", 100, 300, 120, 192)],
            [zone(50, 350)], ["KBS"],
        );
        expect(r.rows.length).toBe(3);
        expect(r.rows[1].split).toBe(true);
        expect(r.rows[1].raw).toBe("KBs4012135");
        expect(r.rows[2].raw).toBe("");
    });
    it("две колонки (две зоны) → бейджи по колонкам", () => {
        const r = canonicalizeRows(
            [w("L1", 100, 100, 120, 96), w("L2", 100, 200, 120, 96), w("R1", 400, 100, 120, 96)],
            [zone(50, 350), zone(380, 650)], ["KBS"],
        );
        expect(r.rows.map((x) => x.raw)).toEqual(["L1", "L2", "R1"]);
        expect(r.rows.map((x) => x.badge)).toEqual([1, 2, 3]);
    });
    it("пустышка «0» остаётся строкой (исключает анализатор)", () => {
        const r = canonicalizeRows([w("0", 100, 100, 20, 96)], [zone(50, 350)], ["KBS"]);
        expect(r.rows.length).toBe(1);
        expect(r.rows[0].raw).toBe("0");
    });
    it("уверенность строки = min слов", () => {
        const r = canonicalizeRows(
            [w("KBS", 100, 100, 60, 96, 0.9), w("114012119", 170, 100, 120, 96, 0.4)],
            [zone(50, 350)], ["KBS"],
        );
        expect(r.rows[0].confidence).toBe(0.4);
    });
});
describe("кириллица в пробах = ошибка (латиница гарантирована)", () => {
    it("KБS → KBS без справочника", () => {
        const r = canonicalizeRows([w("KБS114012119", 100, 100, 120, 96)], [zone(50, 350)], []);
        expect(r.rows[0].clean).toBe("KBS114012119");
    });
    it("KвS → KBS", () => {
        const r = canonicalizeRows([w("KвS114012119", 100, 100, 120, 96)], [zone(50, 350)], []);
        expect(r.rows[0].clean).toBe("KBS114012119");
    });
});
