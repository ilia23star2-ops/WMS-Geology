/** Хранение правок слов (ocr-edit-persist, заход 1). */
import { describe, expect, it } from "vitest";
import { deserializeEdits, editStorageKey, serializeEdits } from "./ocrEditStorage";

describe("ocrEditStorage", () => {
    it("ключ по id задачи", () => {
        expect(editStorageKey(81)).toBe("wms-ocr-edits-81");
    });
    it("roundtrip Map → JSON → Map", () => {
        const m = new Map<number, string>([[3, "KBS114012123"], [7, "KBS114012129"]]);
        const back = deserializeEdits(serializeEdits(m));
        expect(back.get(3)).toBe("KBS114012123");
        expect(back.get(7)).toBe("KBS114012129");
        expect(back.size).toBe(2);
    });
    it("null → пустая Map", () => {
        expect(deserializeEdits(null).size).toBe(0);
    });
    it("битый JSON → пустая Map", () => {
        expect(deserializeEdits("{oops").size).toBe(0);
    });
    it("не-массив и битые записи отбрасываются", () => {
        expect(deserializeEdits('{"a":1}').size).toBe(0);
        const m = deserializeEdits('[[3,"ok"],["x","bad"],[5,7],[9,"good"]]');
        expect(m.size).toBe(2);
        expect(m.get(3)).toBe("ok");
        expect(m.get(9)).toBe("good");
    });
});