import { describe, expect, it } from "vitest";
import { parseSamples, serializeSamples, storageKey } from "./sampleRowsStorage";
import type { RangeEntry } from "../components/ocr/RangesTable";

const row = (id: string): RangeEntry => ({
    id, rawInput: "NV150506", prefix: "NV", middle: "150",
    sequenceFrom: 506, sequenceTo: 506, sequenceDigits: 3, wellName: "150",
    allSeqs: [506], skippedSeqs: [], selectedSeqs: [506],
});

describe("sampleRowsStorage", () => {
    it("ключ включает id задачи", () => {
        expect(storageKey(125)).toBe("wms.ocr.samples.125");
    });
    it("roundtrip сохраняет строки и статусы", () => {
        const out = parseSamples(serializeSamples([row("a")]));
        expect(out).toHaveLength(1);
        expect(out?.[0].id).toBe("a");
        expect(out?.[0].selectedSeqs).toEqual([506]);
    });
    it("битый текст — null", () => {
        expect(parseSamples("{oops")).toBeNull();
    });
    it("чужая форма — null", () => {
        expect(parseSamples(JSON.stringify([{ id: 1 }]))).toBeNull();
    });
});