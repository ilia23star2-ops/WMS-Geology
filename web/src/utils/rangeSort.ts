/**
 * Сортировка списка проб (sample-order): ключи badge (как на фото),
 * tail3 (последние 3 цифры номера), well (скважина) + направление.
 * Чистая функция: не мутирует вход, строки без номера — в конец.
 * Единый источник порядка для таблицы (useOcrRanges.rangesByWell).
 */
import type { RangeEntry } from "../components/ocr/RangesTable";

export type RangeSortKey = "badge" | "tail3" | "well";
export type SortDir = "asc" | "desc";

const norm = (s: string) => (s || "").trim().toUpperCase();
const NONE = "__none__";
const LAST = Number.POSITIVE_INFINITY;

const rowCodes = (r: RangeEntry, numbersByRange: Map<string, string[]>): string[] =>
    numbersByRange.get(r.id) ??
    r.allSeqs.map((s) => r.prefix + r.middle + String(s).padStart(r.sequenceDigits, "0"));

const badgeOf = (r: RangeEntry, orderByCode: Map<string, number>, nums: Map<string, string[]>): number => {
    const vals = rowCodes(r, nums).map((c) => orderByCode.get(norm(c))).filter((x): x is number => x != null);
    return vals.length ? Math.min(...vals) : LAST;
};

const tailOf = (r: RangeEntry, nums: Map<string, string[]>): number => {
    const vals = rowCodes(r, nums)
        .map((c) => (c.match(/(\d{1,3})$/) ?? [])[1])
        .filter(Boolean)
        .map((x) => parseInt(x as string, 10));
    return vals.length ? Math.min(...vals) : LAST;
};

export function sortRangeGroups(
    groups: [string, RangeEntry[]][],
    key: RangeSortKey,
    orderByCode: Map<string, number>,
    numbersByRange: Map<string, string[]>,
    dir: SortDir = "asc",
): [string, RangeEntry[]][] {
    const sign = dir === "desc" ? -1 : 1;
    const rowKey = (r: RangeEntry): number =>
        key === "badge" ? badgeOf(r, orderByCode, numbersByRange) : tailOf(r, numbersByRange);
    // Строки без номера всегда в конце, независимо от направления.
    const cmpRows = (a: RangeEntry, b: RangeEntry): number => {
        const ka = rowKey(a);
        const kb = rowKey(b);
        if (ka === LAST && kb === LAST) return 0;
        if (ka === LAST) return 1;
        if (kb === LAST) return -1;
        return (ka - kb) * sign;
    };
    const rows = groups.map(([well, list]) => [well, [...list].sort(cmpRows)] as [string, RangeEntry[]]);
    if (key === "well") {
        return rows.sort((a, b) => {
            if (a[0] === NONE) return 1;
            if (b[0] === NONE) return -1;
            return a[0].localeCompare(b[0], "ru", { numeric: true }) * sign;
        });
    }
    const groupKey = (list: RangeEntry[]): number => {
        const vals = list.map(rowKey).filter((x) => x !== LAST);
        return vals.length ? Math.min(...vals) : LAST;
    };
    return rows.sort((a, b) => {
        const ka = groupKey(a[1]);
        const kb = groupKey(b[1]);
        if (ka === LAST && kb === LAST) return 0;
        if (ka === LAST) return 1;
        if (kb === LAST) return -1;
        return (ka - kb) * sign;
    });
}