/**
 * Ключ порядка строки списка внутри скважины (list-sync, заход 2).
 * Сортировка по rawInput ломалась: у исправленной строки rawInput = канон
 * (ноль), у остальных = сырой токен OCR (буква O) — коллация ставила
 * исправленную строку выше всех. Ключ = канон из разобранных полей
 * (prefix + middle + sequence), он одинаков для сырых и исправленных.
 * Сырая строка без префикса сортируется по rawInput (группа «Без скважины»).
 * Чистая логика, без UI — покрывается тестами.
 */
export interface OrderableRange {
    prefix: string;
    middle: string;
    sequenceFrom: number;
    sequenceDigits: number;
    rawInput: string;
}

export function rangeOrderKey(r: OrderableRange): string {
    if (!r.prefix) return r.rawInput;
    return r.prefix + r.middle + String(r.sequenceFrom).padStart(r.sequenceDigits, "0");
}