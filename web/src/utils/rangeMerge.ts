/**
 * Мерж списка проб: разобранные диапазоны вытесняют сырые дубли префилла
 * (prefill строит сырые строки, apply добавляет разобранные — без вытеснения
 * список двоится: 30 сырых + 30 разобранных). Чистая функция, без UI.
 * Дедуп симметричный через rangeNumberSet (Set) с обеих сторон.
 */
import type { RangeEntry } from "../components/ocr/RangesTable";
import { rangeNumberSet } from "./ocrSampleAudit";

const norm = (s: string) => (s || "").trim().toUpperCase();

export function mergeRangeRows(
    prev: RangeEntry[],
    added: RangeEntry[],
    rawRows: RangeEntry[],
): RangeEntry[] {
    const have = new Set([...rangeNumberSet(prev)].map(norm));
    const add = added.filter((r) => [...rangeNumberSet([r])].some((c) => !have.has(norm(c))));
    const addRaw = new Set(add.map((r) => norm(r.rawInput)));
    const cleaned = prev.filter((p) => !(p.allSeqs.length === 0 && addRaw.has(norm(p.rawInput))));
    const raw = rawRows.filter((r) => !cleaned.some((p) => p.rawInput === r.rawInput));
    return add.length > 0 || raw.length > 0 ? [...cleaned, ...add, ...raw] : prev;
}