/** Авто-добавление отсутствующих основных зон поверх ручных (П2 zones-autofill, заход 1).
 *
 * Чистая логика: ручные зоны не трогаем; добавляем только рамки, которые
 * детект нашёл для основных типов, отсутствующих в разметке. Покрывается тестами.
 */
import type { OcrZone, OcrZoneType } from "../api/ocr";

export const MAIN_ZONE_TYPES: OcrZoneType[] = [
    "work_order_coded",
    "research_type",
    "sample",
    "container_number",
];

export interface AutofillResult {
    merged: OcrZone[];
    addedTypes: OcrZoneType[];
}

export function mergeMissingZones(
    saved: OcrZone[],
    detected: OcrZone[],
    mainTypes: OcrZoneType[] = MAIN_ZONE_TYPES,
): AutofillResult {
    const present = new Set(saved.map((z) => z.type));
    const merged = [...saved];
    const addedTypes: OcrZoneType[] = [];
    for (const t of mainTypes) {
        if (present.has(t)) continue;
        const found = detected.filter((z) => z.type === t);
        if (found.length === 0) continue;
        merged.push(...found);
        addedTypes.push(t);
        present.add(t);
    }
    return { merged, addedTypes };
}