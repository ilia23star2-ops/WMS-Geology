/**
 * Валидация разметки зон (П2 zones-validation).
 * Слова вне зон (потенциально потерянный контент), пустые зоны (рамка без
 * слов), пересекающиеся зоны (двойное покрытие). Чистая логика, без UI —
 * покрывается тестами. Принадлежность слова зоне — как в zoneExtract (центр).
 * Зона с перечитанным значением не считается пустой: одиночную цифру тары
 * общий OCR не читает, но перечтение зоны её даёт (память перечтений).
 * Схематичная карта наличия зон — для зелёной плашки панели (zones-autosave):
 * участок считается найденным и без рамки, если его значение уже заполнено.
 */
import type { OcrWord, OcrZone } from "../api/ocr";
import { wordsInZone } from "./zoneExtract";

export interface ZoneRect {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
}

/** Прямоугольник зоны; вырожденный bbox (<3 точек) → null. */
export function zoneRect(bbox: number[][]): ZoneRect | null {
    if (!bbox || bbox.length < 3) return null;
    const xs = bbox.map((p) => p[0]);
    const ys = bbox.map((p) => p[1]);
    return {
        minX: Math.min(...xs),
        maxX: Math.max(...xs),
        minY: Math.min(...ys),
        maxY: Math.max(...ys),
    };
}

/** Пересечение с площадью > 0; касание краями не считаем. */
export function rectsOverlap(a: ZoneRect, b: ZoneRect): boolean {
    return a.minX < b.maxX && b.minX < a.maxX && a.minY < b.maxY && b.minY < a.maxY;
}

export interface ZoneValidation {
    /** Индексы слов OCR, не попавших ни в одну зону. */
    outside: number[];
    /** Индексы зон, внутри которых нет ни одного слова и нет перечтения. */
    empty: number[];
    /** Пары индексов пересекающихся зон. */
    overlaps: [number, number][];
}

export function validateZones(
    words: OcrWord[],
    zones: OcrZone[],
    reread: Record<string, string> = {},
): ZoneValidation {
    const ws = words ?? [];
    const zs = zones ?? [];
    const rects = zs.map((z) => zoneRect(z.bbox));

    const outside: number[] = [];
    ws.forEach((w, i) => {
        const covered = zs.some((z) => wordsInZone([w], z.bbox).length > 0);
        if (!covered) outside.push(i);
    });

    const empty: number[] = [];
    zs.forEach((z, i) => {
        if (wordsInZone(ws, z.bbox).length === 0 && !reread[z.type]) empty.push(i);
    });

    const overlaps: [number, number][] = [];
    for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i];
            const b = rects[j];
            if (a && b && rectsOverlap(a, b)) overlaps.push([i, j]);
        }
    }
    return { outside, empty, overlaps };
}

/** Текст предупреждающей плашки; null — проблем нет (чистая функция, тесты). */
export function formatZoneValidation(v: ZoneValidation, labels: string[]): string | null {
    const parts: string[] = [];
    if (v.outside.length > 0) parts.push("слов вне зон: " + v.outside.length);
    if (v.empty.length > 0) {
        parts.push("пустые зоны: " + v.empty.map((i) => labels[i] ?? String(i + 1)).join(", "));
    }
    if (v.overlaps.length > 0) {
        parts.push("пересечения: " + v.overlaps.map(([a, b]) => (a + 1) + "–" + (b + 1)).join(", "));
    }
    if (parts.length === 0) return null;
    return "Проверка зон: " + parts.join(" · ");
}

/** Ожидаемые типы зон этикетки: участок необязателен, остальные — основные. */
export const EXPECTED_ZONE_TYPES = [
    "work_order_coded",
    "research_type",
    "sample",
    "container_number",
    "site",
] as const;

export interface ZonePresence {
    type: string;
    present: boolean;
}

/** Карта наличия зон для схематичной плашки (чистая функция, тесты).
 *  siteDerived — участок найден без рамки (значение заполнено префиллом). */
export function zonePresence(
    zones: { type: string }[],
    opts?: { siteDerived?: boolean },
): ZonePresence[] {
    return EXPECTED_ZONE_TYPES.map((t) => ({
        type: t,
        present:
            (zones ?? []).some((z) => z.type === t) ||
            (t === "site" && !!opts?.siteDerived),
    }));
}

/** Основные зоны, которых нет в разметке (участок не требуем) — для памятки. */
export function missingRequiredZones(presence: ZonePresence[]): string[] {
    return presence.filter((p) => !p.present && p.type !== "site").map((p) => p.type);
}