import { describe, expect, it } from "vitest";

import { ackStorageKey, deserializeAck, serializeAck } from "./ackStorage";

describe("ackStorage", () => {
    it("ключ по задаче и roundtrip подтверждений", () => {
        expect(ackStorageKey(127)).toBe("wms-ocr-ack-127");
        const ack = new Set([2, 13]);
        expect(deserializeAck(serializeAck(ack))).toEqual(ack);
    });

    it("битый JSON и не-массив → пусто", () => {
        expect(deserializeAck(null)).toEqual(new Set());
        expect(deserializeAck("{oops")).toEqual(new Set());
        expect(deserializeAck('{"a":1}')).toEqual(new Set());
    });

    it("не-числа отфильтрованы", () => {
        expect(deserializeAck('[2,"x",13,null]')).toEqual(new Set([2, 13]));
    });
});