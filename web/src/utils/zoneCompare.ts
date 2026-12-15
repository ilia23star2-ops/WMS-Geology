/** Сравнение авто-детекта зон с сохранённой разметкой (П2 zones-auto, заход 2).
 *
 * Чистая логика: не перезаписываем разметку, а находим расхождения,
 * чтобы оператор увидел «не отмечено» и решил сам. Покрывается тестами.
 */
import type { OcrZoneType } from "../api/ocr";

export interface ZoneCompareResult {
    /** Типы зон, которые нашёл детект, но которых нет в разметке. */
    missingTypes: OcrZoneType[];
    detectedSamples: number;
    savedSamples: number;
    /** На сколько номеров проб авто-детект богаче разметки (0 и больше). */
    sampleGap: number;
    hasIssues: boolean;
}

export function compareZoneSets(
    detectedTypes: OcrZoneType[],
    savedTypes: OcrZoneType[],
    detectedSamples: number,
    savedSamples: number,
): ZoneCompareResult {
    const saved = new Set(savedTypes);
    const missingTypes = detectedTypes.filter((t) => !saved.has(t));
    const sampleGap = Math.max(0, detectedSamples - savedSamples);
    return {
        missingTypes,
        detectedSamples,
        savedSamples,
        sampleGap,
        hasIssues: missingTypes.length > 0 || sampleGap > 0,
    };
}