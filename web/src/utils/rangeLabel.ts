/**
 * Каноническая подпись строки списка проб (auto-fix-trusted, заход 3;
 * rawinput-source, 2026-12-22).
 * Список и фото показывают один и тот же номер: разобранные поля диапазона
 * уже нормализованы парсером (O→0, кириллица→латиница), а сырой rawInput
 * хранит буквы-двойники OCR. Для разобранной строки показываем канон из
 * её номеров (одиночный номер или диапазон); для сырой (номеров нет) —
 * маркер UNPARSED_LABEL: сырьё не рисуется как номер (практика §17),
 * сам сырой текст остаётся в панели ошибок разбора и в диалоге правки.
 * Параметр _rawInput сохранён для совместимости вызовов, на вывод не влияет.
 * Чистая логика, без UI — покрывается тестами.
 */
export const UNPARSED_LABEL = "не распознано";

export function rangeDisplayLabel(nums: string[], _rawInput: string): string {
    if (nums.length === 0) return UNPARSED_LABEL;
    if (nums.length === 1) return nums[0];
    return nums[0] + "–" + nums[nums.length - 1];
}

export function rangeBadgeLabel(orders: number[]): string {
    if (orders.length === 0) return "—";
    if (orders.length === 1) return String(orders[0]);
    return Math.min(...orders) + "–" + Math.max(...orders);
}