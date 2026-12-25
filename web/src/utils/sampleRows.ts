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

/** Статус пробы: override → пометки диапазона → размещение сессии. */
export function sampleStatusOf(
    range: RangeEntry,
    seq: number,
    hasSessionCell: boolean,
): SampleStatus {
    const override = range.statusOverrides?.[seq];
    if (override) return override;
    if (range.skippedSeqs.includes(seq)) return "missing";
    if (range.selectedSeqs.includes(seq)) return "selected";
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
export type BulkMark = SampleStatus;

const codeOf = (r: RangeEntry, seq: number): string =>
    `${r.prefix}${r.middle}${String(seq).padStart(r.sequenceDigits, "0")}`;

/** Массовая смена статуса выбранных проб (по кодам). */
export function applyBulkStatus(
    ranges: RangeEntry[],
    codes: Set<string>,
    mark: BulkMark,
): RangeEntry[] {
    return ranges.map((r) => {
        const hit = r.allSeqs.filter((seq) => codes.has(codeOf(r, seq)));
        if (hit.length === 0) return r;
        const skipped = r.skippedSeqs.filter((s) => !hit.includes(s));
        const selected = r.selectedSeqs.filter((s) => !hit.includes(s));
        const overrides = { ...(r.statusOverrides ?? {}) };
        for (const seq of hit) delete overrides[seq];
        if (mark === "missing") return { ...r, skippedSeqs: [...skipped, ...hit], selectedSeqs: selected, statusOverrides: overrides };
        if (mark === "selected") return { ...r, skippedSeqs: skipped, selectedSeqs: [...selected, ...hit], statusOverrides: overrides };
        for (const seq of hit) overrides[seq] = mark;
        return { ...r, skippedSeqs: skipped, selectedSeqs: selected, statusOverrides: overrides };
    });
}

/** Массовое удаление проб по кодам; пустые диапазоны убираются. */
export function removeSeqs(ranges: RangeEntry[], codes: Set<string>): RangeEntry[] {
    return ranges
        .map((r) => {
            const keep = r.allSeqs.filter((seq) => !codes.has(codeOf(r, seq)));
            if (keep.length === r.allSeqs.length) return r;
            return {
                ...r,
                allSeqs: keep,
                skippedSeqs: r.skippedSeqs.filter((s) => keep.includes(s)),
                selectedSeqs: r.selectedSeqs.filter((s) => keep.includes(s)),
            };
        })
        .filter((r) => r.allSeqs.length > 0);
}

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
/** Переименование одной пробы: перенос seq между диапазонами с сохранением пометок. */
export function renameSampleSeq(
    ranges: RangeEntry[],
    rangeId: string,
    seq: number,
    parsed: ParsedSampleRange,
): RangeEntry[] {
    const src = ranges.find((r) => r.id === rangeId);
    if (!src || !src.allSeqs.includes(seq)) return ranges;
    const newSeq = parsed.sequenceFrom;
    const wasSkipped = src.skippedSeqs.includes(seq);
    const wasSelected = src.selectedSeqs.includes(seq);
    const override = src.statusOverrides?.[seq];
    const stripped = ranges
        .map((r) => r.id !== rangeId ? r : {
            ...r,
            allSeqs: r.allSeqs.filter((s) => s !== seq),
            skippedSeqs: r.skippedSeqs.filter((s) => s !== seq),
            selectedSeqs: r.selectedSeqs.filter((s) => s !== seq),
            statusOverrides: Object.fromEntries(Object.entries(r.statusOverrides ?? {}).filter(([k]) => Number(k) !== seq)),
        })
        .filter((r) => r.allSeqs.length > 0);
    const same = stripped.filter((r) => r.prefix === parsed.prefix && r.middle === parsed.middle && r.sequenceDigits === parsed.sequenceDigits);
    if (same.some((r) => r.allSeqs.includes(newSeq))) return ranges;
    const target = same[0];
    const carry = (sk: number[], se: number[], ov?: Record<number, SampleStatus>) => ({
        skippedSeqs: wasSkipped ? [...sk, newSeq] : sk,
        selectedSeqs: wasSelected ? [...se, newSeq] : se,
        statusOverrides: override ? { ...(ov ?? {}), [newSeq]: override } : ov,
    });
    if (target) {
        return stripped.map((r) => r.id !== target.id ? r : {
            ...r,
            allSeqs: [...r.allSeqs, newSeq].sort((a, b) => a - b),
            ...carry(r.skippedSeqs, r.selectedSeqs, r.statusOverrides),
        });
    }
    const entry: RangeEntry = {
        ...parsed,
        id: "rn-" + rangeId + "-" + newSeq,
        rawInput: parsed.prefix + parsed.middle + String(newSeq).padStart(parsed.sequenceDigits, "0"),
        allSeqs: [newSeq],
        ...carry([], [], undefined),
        wellName: src.wellName,
    };
    return [...stripped, entry];
}
