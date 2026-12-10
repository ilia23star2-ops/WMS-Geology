/** Ядро исправления проб: гомоглифы префикса, правила, группы (заход 1). */
import { describe, expect, it } from "vitest";
import {
    applyRules,
    canonicalSampleToken,
    diffToRule,
    groupIssues,
} from "./sampleFixCore";

const PREFIXES = ["KBS", "NV"];
const OPTS = {
    laboratoryPrefixes: PREFIXES,
    siteMatchPatterns: [],
    hasIncomingWorkOrder: false,
};

describe("canonicalSampleToken", () => {
    it("кириллица Б в префиксе становится B при совпадении со справочником", () => {
        const r = canonicalSampleToken("KБS114012119", PREFIXES);
        expect(r.token).toBe("KBS114012119");
        expect(r.changed).toBe(true);
    });

    it("КБЭ становится KBS, хвост не трогается", () => {
        const r = canonicalSampleToken("КБЭ11-012123", PREFIXES);
        expect(r.token).toBe("KBS11-012123");
        expect(r.changed).toBe(true);
    });

    it("латинский префикс не меняется", () => {
        const r = canonicalSampleToken("NV150506", PREFIXES);
        expect(r.token).toBe("NV150506");
        expect(r.changed).toBe(false);
    });

    it("без справочника гомоглифы не применяются", () => {
        const r = canonicalSampleToken("KБS114012119", []);
        expect(r.changed).toBe(false);
    });
});

describe("diffToRule и applyRules", () => {
    it("diff даёт одну замену Б→B", () => {
        expect(diffToRule("KБS114012119", "KBS114012119")).toEqual([
            { from: "Б", to: "B" },
        ]);
    });

    it("разная длина — правила нет", () => {
        expect(diffToRule("KBs 4012135", "KBS114012135")).toEqual([]);
    });

    it("правило применяется к похожему токену", () => {
        const rules = diffToRule("KБS114012119", "KBS114012119");
        expect(applyRules("KБS114012122", rules)).toBe("KBS114012122");
    });
});

describe("groupIssues", () => {
    it("разбираемые пробы не попадают в группы, битые — по типу", () => {
        const buckets = groupIssues(
            ["KБS114012119", "KES11-012122", "NV150506"],
            OPTS,
        );
        const byGroup = Object.fromEntries(buckets.map((b) => [b.group, b.tokens]));
        expect(byGroup["prefix-cyrillic"]).toEqual(["KБS114012119"]);
        expect(byGroup["unknown-prefix"]).toEqual(["KES11-012122"]);
        expect(byGroup["other"]).toBeUndefined();
        expect(JSON.stringify(buckets)).not.toContain("NV150506");
    });
});