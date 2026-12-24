/**
 * Активно ли слово пробы на фото (photo-focus-sync): один источник для обоих
 * направлений — клик по фото (activeWordIndex) и выбор из списка (activeSample).
 * Чистая функция, без UI.
 */
export function isSampleWordActive(
    index: number,
    activeWordIndex: number | null | undefined,
    linkNumber: string | null,
    activeSample: string | null,
): boolean {
    if (activeWordIndex === index) return true;
    return linkNumber != null && activeSample === linkNumber;
}