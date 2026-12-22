/**
 * Контракт единого префилла списка (prefill-order, 2026-12-22).
 * Разобранные → канон-строки; неразобранные → raw через makeRawRange + ошибка.
 */
import { describe, expect, it } from "vitest";

import type { OcrWord } from "../api/ocr";
import { buildListPrefill } from "./listPrefill";
import type { AnalyzerResult } from "./sampleAnalyzer";

const opts = {
    laboratoryPrefixes: ["PNS"],
    siteMatchPatterns: [],
    hasIncomingWorkOrder: false,
};

function makeRes(numbers: string[]): AnalyzerResult {
    return {
        entries: numbers.map((n, i) => ({ index: i, number: n, order: i + 1, bbox: [] })),
        merged: [],
    } as unknown as AnalyzerResult;
}

function makeWords(texts: string[]): OcrWord[] {
    return texts.map((t, i) => ({ index: i, text: t })) as unknown as OcrWord[];
}

describe("buildListPrefill", () => {
    it("разобранный номер → канон-строка без ошибок", () => {
        const { rows, errors } = buildListPrefill(
            makeRes(["PNS06501071"]), makeWords(["PNS06501071"]), opts,
        );
        expect(rows.length).toBe(1);
        expect(rows[0].prefix).toBe("PNS");
        expect(errors.length).toBe(0);
    });

    it("неразобранный токен → raw-строка фабрики + ошибка", () => {
        const { rows, errors } = buildListPrefill(
            makeRes(["MYCOR"]), makeWords(["MYCOR"]), opts,
        );
        expect(rows.length).toBe(1);
        expect(rows[0].prefix).toBe("");
        expect(rows[0].id.startsWith("r-")).toBe(true);
        expect(errors).toEqual(["MYCOR"]);
    });
});