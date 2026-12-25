/**
 * Модель строк проб OCR (sample-range-expand): статус пробы, разбор
 * диапазона в отдельные пробы и применение пометок превью «отсутствует/
 * выбрана». Чистая логика, без UI — покрывается тестами.
 */
import type { ParsedSampleRange } from "./parseSampleInput";
import type { RangeEntry } from "../components/ocr/RangesTable";

export type SampleStatus = "placed" | "awaiting" | "selected" | "missing";

export const SAMPLE_STATUS_LABEL: Record<SampleStatus, string> = {
    placed: "Размещена",
    awaiting: "Ожидает размещения",
    selected: "Выбрана",
    missing: "Отсутствует",
};

export interface SampleRow {
    code: string;
    seq: number;
    status: SampleStatus;
}

export type PreviewMark = "none" | "missing" | "selected";

/** Статус по умолчанию: в сессии оцифровки указана ячейка → размещены. */
export function defaultSampleStatus(hasSessionCell: boolean): SampleStatus {
    return hasSessionCell ? "placed" : "awaiting";
}

/** Диапазон → отдельные пробы (код + seq + статус по умолчанию). */
export function expandRangeToSamples(
    parsed: ParsedSampleRange,
    hasSessionCell: boolean,
): SampleRow[] {
    const { prefix, middle, sequenceFrom, sequenceTo, sequenceDigits } = parsed;
    const status = defaultSampleStatus(hasSessionCell);
    const rows: SampleRow[] = [];
    for (let seq = sequenceFrom; seq <= sequenceTo; seq++) {
        rows.push({
            code: `${prefix}${middle}${String(seq).padStart(sequenceDigits, "0")}`,
            seq,
            status,
        });
    }
    return rows;
}

/** Пометки превью перед добавлением: отсутствует / выбрана / без пометки. */
/** Пометки превью → пропуски/выбранные в границах диапазона. */
/** Номера-продолжение для ручных проб: после максимума фото-бейджей,
 *  в порядке добавления диапазонов; стабильны при сортировках. */
export function manualBadgeMap(
    ranges: RangeEntry[],
    orderByCode: Map<string, number>,
): Map<string, number> {
    let next = 1;
    for (const o of orderByCode.values()) if (o >= next) next = o + 1;
    const out = new Map<string, number>();
    for (const r of ranges) {
        for (const seq of r.allSeqs) {
            const code = `${r.prefix}${r.middle}${String(seq).padStart(r.sequenceDigits, "0")}`;
            if (orderByCode.has(code) || out.has(code)) continue;
            out.set(code, next);
            next += 1;
        }
    }
    return out;
}

export function marksToSeqs(
    marks: Record<number, PreviewMark>,
    sequenceFrom: number,
    sequenceTo: number,
): { skippedSeqs: number[]; selectedSeqs: number[] } {
    const skippedSeqs: number[] = [];
    const selectedSeqs: number[] = [];
    for (let seq = sequenceFrom; seq <= sequenceTo; seq++) {
        const m = marks[seq];
        if (m === "missing") skippedSeqs.push(seq);
        if (m === "selected") selectedSeqs.push(seq);
    }
    return { skippedSeqs, selectedSeqs };
}

/** Свободные (не занятые) непрерывные куски диапазона. */
export function splitFreeRuns(
    sequenceFrom: number,
    sequenceTo: number,
    blocked: Set<number>,
): { from: number; to: number }[] {
    const runs: { from: number; to: number }[] = [];
    let start: number | null = null;
    for (let seq = sequenceFrom; seq <= sequenceTo; seq++) {
        if (blocked.has(seq)) {
            if (start !== null) { runs.push({ from: start, to: seq - 1 }); start = null; }
        } else if (start === null) start = seq;
    }
    if (start !== null) runs.push({ from: start, to: sequenceTo });
    return runs;
}

export function applyPreviewMarks(
    rows: SampleRow[],
    marks: Record<number, PreviewMark>,
): SampleRow[] {
    return rows.map((r) => {
        const m = marks[r.seq];
        if (m === "missing") return { ...r, status: "missing" as SampleStatus };
        if (m === "selected") return { ...r, status: "selected" as SampleStatus };
        return r;
    });
}