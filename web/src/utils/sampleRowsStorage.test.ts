import { describe, expect, it } from "vitest";
import {
    loadStep,
    parseSamples,
    serializeSamples,
    storageKey,
    writeStep,
} from "./sampleRowsStorage";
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

describe("loadStep/writeStep (§17)", () => {
    it("до гидрации запись молчит", () => {
        expect(writeStep({ hydratedKey: null }, [row("a")])).toBeNull();
    });
    it("после гидрации запись идёт в ключ задачи", () => {
        const w = writeStep({ hydratedKey: storageKey(125) }, [row("a")]);
        expect(w?.key).toBe("wms.ocr.samples.125");
        expect(parseSamples(w?.text ?? "")?.[0].id).toBe("a");
    });
    it("loadStep грузит сохранённое и гидрирует ключ", () => {
        const stored = serializeSamples([row("a")]);
        const step = loadStep(125, () => stored);
        expect(step.state.hydratedKey).toBe(storageKey(125));
        expect(step.ranges?.[0].id).toBe("a");
    });
    it("пустая/битая память — ranges null, ключ гидрирован", () => {
        expect(loadStep(125, () => null).ranges).toBeNull();
        expect(loadStep(125, () => "{oops").ranges).toBeNull();
        expect(loadStep(125, () => null).state.hydratedKey).toBe(storageKey(125));
    });
    it("taskId null — ни загрузки, ни записи", () => {
        const step = loadStep(null, () => serializeSamples([row("a")]));
        expect(step.state.hydratedKey).toBeNull();
        expect(step.ranges).toBeNull();
        expect(writeStep(step.state, [row("a")])).toBeNull();
    });
    it("двойной монтаж идемпотентен; смена задачи пишет новый ключ", () => {
        const stored = serializeSamples([row("a")]);
        const s1 = loadStep(125, () => stored);
        const s2 = loadStep(125, () => stored);
        expect(s1).toEqual(s2);
        const s3 = loadStep(126, () => null);
        expect(writeStep(s3.state, [row("b")])?.key).toBe(storageKey(126));
    });
});