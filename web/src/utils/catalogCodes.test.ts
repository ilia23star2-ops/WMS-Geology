import { describe, expect, it } from "vitest";
import { codesByIds } from "./catalogCodes";

describe("codesByIds", () => {
  const items = [
    { id: 1, code: "TST" },
    { id: 2, code: "СЕВ" },
    { id: 5, code: "ЛАБ-1" },
  ];

  it("пустой массив — тире-заглушка", () => {
    expect(codesByIds([], items)).toBe("—");
  });

  it("undefined ids — тире-заглушка", () => {
    expect(codesByIds(undefined, items)).toBe("—");
  });

  it("все id сопоставляются — join через запятую", () => {
    expect(codesByIds([1, 2], items)).toBe("TST, СЕВ");
  });

  it("id без matching — показывается сам id", () => {
    expect(codesByIds([999, 1], items)).toBe("999, TST");
  });

  it("undefined items — fallback на id", () => {
    expect(codesByIds([1, 2], undefined)).toBe("1, 2");
  });

  it("один элемент — без запятой", () => {
    expect(codesByIds([5], items)).toBe("ЛАБ-1");
  });
});
