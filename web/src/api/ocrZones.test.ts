import { describe, expect, it } from "vitest";

import {
    formatRereadNotice,
    rereadFieldPatch,
    zonesNeedingReread,
    withRereadValue,
    resolvePhotoContainerNumber,
    type OcrRereadResult,
} from "./ocrZones";

const base: OcrRereadResult = {
    zone_type: "container_number",
    text: "3",
    value: "3",
    confidence: 0.97,
    error: null,
};

describe("formatRereadNotice", () => {
    it("показывает разобранное значение и уверенность", () => {
        const s = formatRereadNotice("Номер тары", base);
        expect(s).toContain("значение 3");
        expect(s).toContain("0.97");
    });

    it("при неразобранном значении просит вписать вручную", () => {
        const s = formatRereadNotice("Номер тары", { ...base, text: "7 4", value: "" });
        expect(s).toContain("не разобрано");
        expect(s).toContain("7 4");
        expect(s).toContain("впишите вручную");
    });

    it("при ошибке показывает текст ошибки", () => {
        const s = formatRereadNotice("Номер тары", { ...base, error: "timeout" });
        expect(s).toContain("ошибка — timeout");
    });
});

describe("rereadFieldPatch", () => {
    it("тару ведёт в поле номера тары", () => {
        expect(rereadFieldPatch("container_number", base)).toEqual({
            field: "container_number",
            value: "3",
        });
    });

    it("без разобранного значения берёт сырой текст", () => {
        expect(rereadFieldPatch("container_number", { ...base, value: "" })).toEqual({
            field: "container_number",
            value: "3",
        });
    });

    it("Н/З ведёт в своё поле", () => {
        expect(
            rereadFieldPatch("work_order_coded", { ...base, value: "21-ПЕРШ00046" }),
        ).toEqual({ field: "work_order_coded", value: "21-ПЕРШ00046" });
    });

    it("ТИ ведёт в своё поле", () => {
        expect(rereadFieldPatch("research_type", { ...base, value: "ДА" })).toEqual({
            field: "research_type",
            value: "ДА",
        });
    });

    it("участок ведёт в своё поле", () => {
        expect(rereadFieldPatch("site", { ...base, value: "PNS" })).toEqual({
            field: "site",
            value: "PNS",
        });
    });

    it("пробы не трогают поля шапки", () => {
        expect(rereadFieldPatch("sample", base)).toBeNull();
    });

    it("при ошибке ничего не заполняет", () => {
        expect(rereadFieldPatch("container_number", { ...base, error: "timeout" })).toBeNull();
    });

    it("дробь №4/2 даёт номер этой тары, а не сырьё", () => {
        expect(rereadFieldPatch("container_number", { ...base, value: "№4/2" })).toEqual({
            field: "container_number",
            value: "2",
        });
    });

    it("подпись «6 ящ.» даёт номер 6", () => {
        expect(rereadFieldPatch("container_number", { ...base, value: "6 ящ." })).toEqual({
            field: "container_number",
            value: "6",
        });
    });

    it("Н/З с буквой О чинится в ноль", () => {
        expect(rereadFieldPatch("work_order_coded", { ...base, value: "21-ПЕРШО0046" })).toEqual({
            field: "work_order_coded",
            value: "21-ПЕРШ00046",
        });
    });
});

describe("zonesNeedingReread", () => {
    it("зона тары без значения попадает в перечень", () => {
        expect(zonesNeedingReread([{ type: "container_number" }], { container_number: null })).toEqual([{ index: 0, zoneType: "container_number" }]);
    });
    it("зона со значением не перечитывается", () => {
        expect(zonesNeedingReread([{ type: "container_number" }], { container_number: "3" })).toEqual([]);
    });
    it("пробы не перечитываются автоматически", () => {
        expect(zonesNeedingReread([{ type: "sample" }], {})).toEqual([]);
    });
    it("входящий Н/З не перечитывается автоматически", () => {
        expect(zonesNeedingReread([{ type: "work_order_incoming" }], {})).toEqual([]);
    });
});

describe("withRereadValue", () => {
    it("добавляет значение поля", () => {
        expect(withRereadValue({}, "container_number", "3")).toEqual({ container_number: "3" });
    });
    it("перезаписывает прежнее значение", () => {
        expect(withRereadValue({ container_number: "7" }, "container_number", "3")).toEqual({ container_number: "3" });
    });
});

describe("resolvePhotoContainerNumber", () => {
    it("память перечтения важнее серверного номера", () => {
        expect(resolvePhotoContainerNumber("7", "3")).toBe("3");
    });
    it("без перечтения берёт серверный номер", () => {
        expect(resolvePhotoContainerNumber(null, undefined)).toBeNull();
        expect(resolvePhotoContainerNumber("7", undefined)).toBe("7");
    });
});