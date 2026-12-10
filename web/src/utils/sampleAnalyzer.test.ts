/** Анализатор проб: связка один-к-одному, порядок чтения, счётчики (заход 3). */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import type { AuditRange } from "./ocrSampleAudit";
import { analyzeSamples } from "./sampleAnalyzer";

function w(text: string, x: number, y: number, width = 120): OcrWord {
    return {
        text,
        confidence: 0.9,
        bbox: [[x, y], [x + width, y], [x + width, y + 20], [x, y + 20]],
    } as OcrWord;
}

function range(id: string, prefix: string, middle: string, seq: number): AuditRange {
    return {
        id,
        prefix,
        middle,
        sequenceFrom: seq,
        sequenceTo: seq,
        sequenceDigits: 3,
        skippedSeqs: [],
    };
}

const P = ["KBS"];

describe("связка один-к-одному", () => {
    it("слово достаётся точному диапазону, терпимый остаётся без фото", () => {
        const words = [w("KBS114012119", 100, 100)];
        const ranges = [
            range("a", "KBS", "114012", 119),
            range("b", "KBS", "114012", 118),
        ];
        const res = analyzeSamples(words, ranges, P);
        expect(res.entries[0].rangeId).toBe("a");
        expect(res.rangeStatus.get("b")).toBe("not-on-photo");
        expect(res.counts.notOnPhoto).toBe(1);
    });
});

describe("порядок чтения", () => {
    it("сверху вниз по колонке, колонки слева направо", () => {
        const words = [
            w("KBS114012119", 100, 100),
            w("KBS114012120", 100, 200),
            w("KBS114012140", 400, 100),
        ];
        const res = analyzeSamples(words, [], P);
        const byNumber = Object.fromEntries(res.entries.map((e) => [e.number, e.order]));
        expect(byNumber["KBS114012119"]).toBe(1);
        expect(byNumber["KBS114012120"]).toBe(2);
        expect(byNumber["KBS114012140"]).toBe(3);
    });
});

describe("классификация и счётчики", () => {
    it("скаляр не считается пробой", () => {
        const words = [w("KBS114012119", 100, 100), w("24-КРУТ00740", 100, 20)];
        const res = analyzeSamples(words, [], P, { scalars: ["24-КРУТ00740"] });
        expect(res.counts.photo).toBe(1);
        expect(res.wordClass.get(1)).toBe("scalar");
    });

    it("серых и проблем одинаково: notOnPhoto = число диапазонов без фото", () => {
        const words = [w("KBS114012119", 100, 100)];
        const ranges = [
            range("a", "KBS", "114012", 119),
            range("b", "KBS", "114012", 120),
            range("c", "KBS", "114012", 121),
        ];
        const res = analyzeSamples(words, ranges, P);
        const grey = ranges.filter((r) => res.rangeStatus.get(r.id) === "not-on-photo").length;
        expect(res.counts.notOnPhoto).toBe(grey);
        expect(grey).toBe(2);
    });
});
describe("пред-подготовка в анализаторе", () => {
    it("сырой токен с пробелами/регистром классифицируется как проба", () => {
        const words = [w(" kb s 114012119 ", 100, 100)];
        const res = analyzeSamples(words, [], ["KBS"]);
        expect(res.counts.photo).toBe(1);
        expect(res.entries[0].number).toBe("KBS114012119");
    });
});
