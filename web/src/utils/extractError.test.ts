import { describe, expect, it } from "vitest";
import { extractError } from "./extractError";

describe("extractError", () => {
  it("DRF field-error (dict of lists) — возвращает все поля через ;", () => {
    const err = {
      response: {
        data: {
          code: ["Код участка: только буквы, цифры и дефис."],
          name: ["Обязательное поле."],
        },
      },
    };
    expect(extractError(err)).toBe(
      "code: Код участка: только буквы, цифры и дефис.; name: Обязательное поле.",
    );
  });

  it("non_field_errors — join через ;", () => {
    const err = {
      response: {
        data: { non_field_errors: ["Конфликт данных.", "Проверьте поля."] },
      },
    };
    expect(extractError(err)).toBe("Конфликт данных.; Проверьте поля.");
  });

  it("data.error — строка напрямую", () => {
    const err = { response: { data: { error: "Не авторизован" } } };
    expect(extractError(err)).toBe("Не авторизован");
  });

  it("data.detail — строка напрямую", () => {
    const err = { response: { data: { detail: "Not found" } } };
    expect(extractError(err)).toBe("Not found");
  });

  it("неизвестная структура — null", () => {
    expect(extractError({})).toBe(null);
    expect(extractError(null)).toBe(null);
    expect(extractError("string")).toBe(null);
  });
});
