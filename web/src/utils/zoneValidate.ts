/**
 * Валидация разметки зон (П2 zones-validation).
 * Слова вне зон (потенциально потерянный контент), пустые зоны (рамка без
 * слов), пересекающиеся зоны (двойное покрытие). Чистая логика, без UI —
 * покрывается тестами. Принадлежность слова зоне — как в zoneExtract (центр).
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
    /** Индексы зон, внутри которых нет ни одного слова. */
    empty: number[];
    /** Пары индексов пересекающихся зон. */
    overlaps: [number, number][];
}

export function validateZones(words: OcrWord[], zones: OcrZone[]): ZoneValidation {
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
        if (wordsInZone(ws, z.bbox).length === 0) empty.push(i);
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