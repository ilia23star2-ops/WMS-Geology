/**
 * Компактные тексты плашек панели зон (П2 zones-validation).
 * Длинные списки (например «не разобрано» на 30 номеров) сворачиваются
 * в первые элементы + счётчик остатка, чтобы плашка не занимала пол-экрана.
 * Чистая логика, без UI — покрывается тестами.
 */
export function compactList(items: string[], limit = 3): string {
    if (items.length <= limit) return items.join(", ");
    return items.slice(0, limit).join(", ") + " … ещё " + (items.length - limit);
}