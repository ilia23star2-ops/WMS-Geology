import { describe, expect, it } from "vitest";

import {
    formatRereadNotice,
    rereadFieldPatch,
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

    it("пробы не трогают поля шапки", () => {
        expect(rereadFieldPatch("sample", base)).toBeNull();
    });

    it("при ошибке ничего не заполняет", () => {
        expect(rereadFieldPatch("container_number", { ...base, error: "timeout" })).toBeNull();
    });
});