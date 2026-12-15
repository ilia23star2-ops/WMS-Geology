import { describe, expect, it } from "vitest";

import { compareZoneSets } from "./zoneCompare";

describe("compareZoneSets", () => {
    it("помечает тип зоны, найденный детектом, но отсутствующий в разметке", () => {
        const r = compareZoneSets(["site", "sample"], ["site"], 10, 10);
        expect(r.missingTypes).toEqual(["sample"]);
        expect(r.hasIssues).toBe(true);
    });

    it("не считает проблемой, когда разметка покрывает всё детектом найденное", () => {
        const r = compareZoneSets(["site", "sample"], ["site", "sample", "work_order_coded"], 10, 10);
        expect(r.missingTypes).toEqual([]);
        expect(r.hasIssues).toBe(false);
    });

    it("считает положительную нехватку номеров проб", () => {
        const r = compareZoneSets(["sample"], ["sample"], 29, 20);
        expect(r.sampleGap).toBe(9);
        expect(r.hasIssues).toBe(true);
    });

    it("не считает проблемой, когда в разметке номеров больше, чем нашёл детект", () => {
        const r = compareZoneSets(["sample"], ["sample"], 20, 29);
        expect(r.sampleGap).toBe(0);
        expect(r.hasIssues).toBe(false);
    });
});