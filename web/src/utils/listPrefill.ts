/**
 * Единый префилл списка проб (prefill-order, 2026-12-22).
 * Список рождается один раз из зонного анализатора (OcrReviewPage);
 * сырые строки — через makeRawRange (единая фабрика, rawinput-factory).
 * Чистая логика, без UI — покрывается тестами.
 */
import type { OcrWord } from "../api/ocr";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { makeRawRange } from "./ocrRangeHelpers";
import type { AnalyzerResult } from "./sampleAnalyzer";
import { buildPerRow, type PerRowOptions } from "./samplePerRow";

export interface ListPrefillResult {
    rows: RangeEntry[];
    errors: string[];
}

export function buildListPrefill(
    res: AnalyzerResult,
    words: OcrWord[],
    opts: PerRowOptions,
): ListPrefillResult {
    const pr = buildPerRow(res, words, opts);
    const rows: RangeEntry[] = [...pr.rows];
    const errors: string[] = [];
    for (const raw of pr.raw) {
        errors.push(raw.raw);
        rows.push(makeRawRange(raw.raw));
    }
    return { rows, errors };
}