/**
 * Хелперы диапазонов проб OCR (вынесено из OcrReviewPage, 6e-2-web-fix5).
 * Чистая логика, без UI — покрывается тестами.
 */
import { rangeNumbers, type AuditRange } from "./ocrSampleAudit";
import type { SampleGroup } from "../api/ocr";
import type { RangeEntry } from "../components/ocr/RangesTable";

export function newRangeId(): string {
    return `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function makeAllSeqs(from: number, to: number): number[] {
    const out: number[] = [];
    for (let i = from; i <= to; i++) out.push(i);
    return out;
}

export function groupSeqsToRanges(
    r: RangeEntry,
    seqs: number[],
    status: "NORMAL" | "SELECTED",
    wellName: string | null,
): SampleGroup[] {
    if (seqs.length === 0) return [];
    const sorted = [...seqs].sort((a, b) => a - b);
    const groups: SampleGroup[] = [];
    let start = sorted[0];
    let prev = sorted[0];
    for (let i = 1; i < sorted.length; i++) {
        if (sorted[i] === prev + 1) {
            prev = sorted[i];
        } else {
            groups.push({
                prefix: r.prefix,
                middle: r.middle,
                sequence_from: start,
                sequence_to: prev,
                sequence_digits: r.sequenceDigits,
                well_name: wellName,
                status,
            });
            start = sorted[i];
            prev = sorted[i];
        }
    }
    groups.push({
        prefix: r.prefix,
        middle: r.middle,
        sequence_from: start,
        sequence_to: prev,
        sequence_digits: r.sequenceDigits,
        well_name: wellName,
        status,
    });
    return groups;
}

/**
 * Группы проб для approve: пропущенные исключаются, выбранные идут отдельно.
 * Скважина = middle, если Н/З входящий не заполнен (нешифрованные пробы).
 */
export function buildSampleGroups(
    ranges: RangeEntry[],
    hasIncoming: boolean,
): SampleGroup[] {
    const out: SampleGroup[] = [];
    for (const r of ranges) {
        if (!r.prefix) continue;
        const wellName = hasIncoming ? null : r.middle;
        const skipped = new Set(r.skippedSeqs);
        const selected = new Set(r.selectedSeqs);
        const normal = r.allSeqs.filter((s) => !skipped.has(s) && !selected.has(s));
        const selArr = r.allSeqs.filter((s) => selected.has(s) && !skipped.has(s));
        out.push(...groupSeqsToRanges(r, normal, "NORMAL", wellName));
        out.push(...groupSeqsToRanges(r, selArr, "SELECTED", wellName));
    }
    return out;
}
/** Число проб в списке: разбираемые номера + по одной на raw-строку. */
export function listSampleCount(ranges: AuditRange[]): number {
    let n = 0;
    for (const r of ranges) {
        if (!r.prefix) n += 1;
        else n += rangeNumbers(r).length;
    }
    return n;
}

/** Сырой токен содержал ошибку, которую нормализация исправила (i→1, кириллица префикса). */
export function tokenWasAutoCorrected(raw: string): boolean {
    const compact = (raw ?? "").toUpperCase().replace(/s+/g, "");
    if (!compact) return false;
    if (/[OILІО](?=[0-9])/.test(compact)) return true;
    const head = (compact.match(/^[A-ZА-ЯЁ]+/) ?? [""])[0];
    return /[А-ЯЁ]/.test(head);
}

/** Единая палитра фото=список: зелёный=чисто, фиолетовый=авто-фикс, красный=проблема. */
export const SAMPLE_COLOR_OK = "#2E7D32";
export const SAMPLE_COLOR_FIXED = "#8E24AA";
export const SAMPLE_COLOR_PROBLEM = "#D81B60";
export function sampleWordColor(status: string | null, rawText: string): string | null {
    if (!status) return null;
    if (status === "anomaly" || status === "missing") return SAMPLE_COLOR_PROBLEM;
    return tokenWasAutoCorrected(rawText) ? SAMPLE_COLOR_FIXED : SAMPLE_COLOR_OK;
}

/** Raw-строка для непарсящейся правки: видна в «Без скважины», в backend не уходит.
 * id опционален: авто-сырые передают детерминированный raw-канон, ручные получают newRangeId. */
export function makeRawRange(clean: string, id?: string): RangeEntry {
    return {
        id: id ?? newRangeId(),
        rawInput: clean,
        prefix: "",
        middle: clean,
        sequenceFrom: 1,
        sequenceTo: 1,
        sequenceDigits: 1,
        wellName: null,
        allSeqs: [1],
        skippedSeqs: [],
        selectedSeqs: [],
    };
}

export const SAMPLE_COLOR_ATTENTION = "#F9A825";
/** Цвет оценки повреждения: ok=зелёный, attention=жёлтый, bad=красный, fixed=фиолетовый. */
export function sampleGradeColor(grade: "ok" | "attention" | "bad" | "fixed"): string {
    if (grade === "fixed") return SAMPLE_COLOR_FIXED;
    if (grade === "attention") return SAMPLE_COLOR_ATTENTION;
    if (grade === "bad") return SAMPLE_COLOR_PROBLEM;
    return SAMPLE_COLOR_OK;
}
