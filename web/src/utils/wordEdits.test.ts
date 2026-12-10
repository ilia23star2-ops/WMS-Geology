/** applyWordEdits: правки меняют текст, геометрия и остальные слова целы. */
import { describe, expect, it } from "vitest";
import type { OcrWord } from "../api/ocr";
import { applyWordEdits } from "./wordEdits";

function w(text: string): OcrWord {
    return { text, confidence: 0.5, bbox: [[100, 100], [220, 100], [220, 196], [100, 196]] } as OcrWord;
}

describe("applyWordEdits", () => {
    it("без правок — тот же массив", () => {
        const words = [w("XESF012125")];
        expect(applyWordEdits(words, new Map())).toBe(words);
    });
    it("правка меняет только своё слово", () => {
        const words = [w("XESF012125"), w("KBS114012140")];
        const out = applyWordEdits(words, new Map([[0, "KBS114012125"]]));
        expect(out[0].text).toBe("KBS114012125");
        expect(out[1].text).toBe("KBS114012140");
    });
    it("геометрия сохраняется", () => {
        const words = [w("XESF012125")];
        const out = applyWordEdits(words, new Map([[0, "KBS114012125"]]));
        expect(out[0].bbox).toEqual(words[0].bbox);
    });
});