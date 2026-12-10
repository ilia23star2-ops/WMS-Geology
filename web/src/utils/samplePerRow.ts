/**
 * По-пробные строки списка (ocr-sample-per-row, заход 1).
 *
 * Одна проба фото = одна строка списка: разбираемые → RangeEntry с сырым
 * текстом OCR, неразбираемые → raw-строка (тоже видна в списке), склейка
 * помечается merged. Approve не ломается: buildSampleGroups склеивает
 * последовательные seq обратно в диапазоны.
 * Чистая логика, без UI — покрывается тестами.
 */
import type { OcrWord } from "../api/ocr";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { makeAllSeqs, newRangeId } from "./ocrRangeHelpers";
import { parseSampleInput } from "./parseSampleInput";
import type { AnalyzerResult } from "./sampleAnalyzer";

export interface RawSampleRow {
    index: number;
    order: number;
    raw: string;
    bbox: number[][];
    merged: boolean;
}

export interface PerRowResult {
    rows: RangeEntry[];
    raw: RawSampleRow[];
}

export interface PerRowOptions {
    laboratoryPrefixes: string[];
    siteMatchPatterns: string[];
    hasIncomingWorkOrder: boolean;
}

export function buildPerRow(
    res: AnalyzerResult,
    words: OcrWord[],
    opts: PerRowOptions,
): PerRowResult {
    const rows: RangeEntry[] = [];
    const raw: RawSampleRow[] = [];
    const mergedIdx = new Set(res.merged.map((m) => m.index));
    for (const e of res.entries) {
        const text = words[e.index]?.text ?? e.number;
        const isMerged = mergedIdx.has(e.index);
        const parsed = parseSampleInput(e.number, opts);
        if (!isMerged && parsed.ok) {
            rows.push({
                id: newRangeId(),
                rawInput: text,
                ...parsed.value,
                allSeqs: makeAllSeqs(parsed.value.sequenceFrom, parsed.value.sequenceTo),
                skippedSeqs: [],
                selectedSeqs: [],
            });
        } else {
            raw.push({
                index: e.index,
                order: e.order,
                raw: text,
                bbox: e.bbox,
                merged: mergedIdx.has(e.index),
            });
        }
    }
    return { rows, raw };
}