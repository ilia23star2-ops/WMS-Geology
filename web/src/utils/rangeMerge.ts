/**
 * Мерж списка проб: разобранные диапазоны вытесняют сырые дубли префилла
 * и apply. Сравнение — в форме канона normalizeToken (rangeNumberSet кладёт
 * коды именно в ней), плюс дедуп сырых строк между собой по тому же канону
 * токена (И-12). Чистая функция, без UI.
 */
import type { RangeEntry } from "../components/ocr/RangesTable";
import { normalizeToken, rangeNumberSet } from "./ocrSampleAudit";

export function mergeRangeRows(
    prev: RangeEntry[],
    added: RangeEntry[],
    rawRows: RangeEntry[],
): RangeEntry[] {
    const have = new Set([...rangeNumberSet(prev)]);
    const add = added.filter((r) => [...rangeNumberSet([r])].some((c) => !have.has(c)));
    const addCodes = new Set([...rangeNumberSet(add)]);
    const isRawRow = (r: RangeEntry) => r.allSeqs.length === 0;
    const cleaned = prev.filter((p) => !(isRawRow(p) && addCodes.has(normalizeToken(p.rawInput))));
    const covered = new Set([...rangeNumberSet(cleaned), ...addCodes]);
    const prevRawTokens = new Set(cleaned.filter(isRawRow).map((p) => normalizeToken(p.rawInput)));
    const raw = rawRows.filter(
        (r) =>
            !covered.has(normalizeToken(r.rawInput)) &&
            !prevRawTokens.has(normalizeToken(r.rawInput)),
    );
    return add.length > 0 || raw.length > 0 ? [...cleaned, ...add, ...raw] : prev;
}