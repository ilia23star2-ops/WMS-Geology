import { describe, expect, it } from "vitest";
import { composeRangeInput, duplicateCodes } from "./sampleAddDialog";

describe("composeRangeInput", () => {
    it("база и конец диапазона склеиваются дефисом", () => {
        expect(composeRangeInput("NV150506", "070")).toBe("NV150506-070");
    });
    it("без конца — только база, пробелы срезаются", () => {
        expect(composeRangeInput(" NV150506 ", "")).toBe("NV150506");
    });
});

describe("duplicateCodes", () => {
    const existing = new Set(["NV150506"]);
    it("находит дубль по канону", () => {
        expect(duplicateCodes(["NV150506", "NV150507"], existing)).toEqual(["NV150506"]);
    });
    it("регистр и пробелы не мешают детекции", () => {
        expect(duplicateCodes([" nv150506 "], existing)).toEqual(["NV150506"]);
    });
    it("пустой список — дублей нет", () => {
        expect(duplicateCodes([], existing)).toEqual([]);
    });
});