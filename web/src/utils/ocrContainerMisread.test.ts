/**
 * Искажения маркера «№» и пробелы вокруг дроби в подписи тары
 * (header-zones, 2026-12-22). Реальные кадры: «№3/2», «№4/2», «6 ящ.»;
 * OCR читает маркер как «јё» — раньше парсер сдавался, и фолбэк
 * выдирал все цифры («32» вместо «2»).
 */
import { describe, expect, it } from "vitest";

import { parseContainerLabel } from "./zoneExtract";

describe("parseContainerLabel: искажения маркера и дроби", () => {
    it("кириллическое «јё» вместо «№» — дробь разбирается", () => {
        expect(parseContainerLabel("јё3/2").containerNumber).toBe("2");
    });

    it("латинское «JE» вместо «№» — дробь разбирается", () => {
        expect(parseContainerLabel("JE3/2").containerNumber).toBe("2");
    });

    it("пробелы вокруг дроби не мешают", () => {
        expect(parseContainerLabel("№ 4 / 2").containerNumber).toBe("2");
    });

    it("чистая дробь по-прежнему даёт номер этой тары", () => {
        expect(parseContainerLabel("№3/2").containerNumber).toBe("2");
    });

    it("номер с сокращением типа разбирается вместе с типом", () => {
        const label = parseContainerLabel("6 ящ.", ["Ящик"]);
        expect(label.containerNumber).toBe("6");
        expect(label.containerType).toBe("Ящик");
    });
});