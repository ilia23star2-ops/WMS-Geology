/** Единая палитра фото=список (ocr-visualization, заход 1). */
import { describe, expect, it } from "vitest";
import {
    SAMPLE_COLOR_FIXED,
    SAMPLE_COLOR_OK,
    SAMPLE_COLOR_PROBLEM,
    sampleWordColor,
} from "./ocrRangeHelpers";

describe("sampleWordColor", () => {
    it("covered + чистый токен → зелёный", () => {
        expect(sampleWordColor("covered", "KBS114012119")).toBe(SAMPLE_COLOR_OK);
    });
    it("covered + авто-исправленный → фиолетовый", () => {
        expect(sampleWordColor("covered", "KBSi14012136")).toBe(SAMPLE_COLOR_FIXED);
    });
    it("anomaly → красный", () => {
        expect(sampleWordColor("anomaly", "KBS114012119")).toBe(SAMPLE_COLOR_PROBLEM);
    });
    it("missing → красный", () => {
        expect(sampleWordColor("missing", "KBS114012119")).toBe(SAMPLE_COLOR_PROBLEM);
    });
    it("нет статуса (не проба) → null", () => {
        expect(sampleWordColor(null, "KBS114012119")).toBeNull();
    });
});