/**
 * Единый анализатор проб (ocr-sample-fixloop → canonicalizer-structural заход 3).
 *
 * Структуру даёт канонизатор (строки зон проб, бейджи, разрезанные склейки);
 * анализатор отвечает за смысл:
 *  - строка зоны проб = кандидат; пустышки (один символ, пусто, <3 цифр,
 *    нет букв, скаляры шапки) исключаются из проб и счётчика;
 *  - вторая половина склейки (пустая) = «ждёт ввода», счётчик +1;
 *  - связка строки фото и номера списка один-к-одному;
 *  - единый статус диапазона и согласованные счётчики.
 * Нет зон проб → пусто (человек рисует зоны). Чистая логика, без UI.
 */
import type { OcrWord, OcrZone } from "../api/ocr";
import {
    isScalarVariant,
    normalizeToken,
    oneEditApart,
    rangeNumbers,
    type AuditContext,
    type AuditRange,
    type SampleWordLink,
    type SampleWordStatus,
} from "./ocrSampleAudit";
import { canonicalizeRows } from "./sampleCanonicalizer";
import { tokenWasAutoCorrected } from "./ocrRangeHelpers";
import { analyzeConsensus } from "./sampleConsensus";

export type WordClass = "sample" | "scalar" | "noise";
export type RangeStatus = "duplicate" | "anomaly" | "not-on-photo" | "covered" | "unknown";
export type SampleGrade = "ok" | "attention" | "bad" | "fixed";

export interface SampleEntry {
    index: number;
    order: number;
    number: string;
    bbox: number[][];
    confidence: number;
    rangeId: string | null;
}

export interface AnalyzerResult {
    entries: SampleEntry[];
    wordClass: Map<number, WordClass>;
    rangeStatus: Map<string, RangeStatus>;
    grades: Map<number, SampleGrade>;
    merged: { index: number; bbox: number[][]; expected: number }[];
    counts: {
        photo: number;
        list: number;
        missing: number;
        notOnPhoto: number;
        duplicates: number;
    };
}

function lev(a: string, b: string): number {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (!m || !n) return m || n;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
        const cur = [i];
        for (let j = 1; j <= n; j++) {
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        prev = cur;
    }
    return prev[n];
}

export function analyzeSamples(
    words: OcrWord[],
    ranges: AuditRange[],
    validPrefixes: string[] = [],
    ctx?: AuditContext,
    anomalyIds: string[] = [],
): AnalyzerResult {
    const { rows } = canonicalizeRows(
        words,
        (ctx?.zones ?? []) as unknown as OcrZone[],
        validPrefixes,
    );
    const scalars = new Set(
        (ctx?.scalars ?? []).map((s) => normalizeToken(s ?? "", validPrefixes)).filter(Boolean),
    );
    const anomalySet = new Set(anomalyIds);

    const wordClass = new Map<number, WordClass>();
    const entries: SampleEntry[] = [];
    const merged: { index: number; bbox: number[][]; expected: number }[] = [];

    for (const row of rows) {
        // Вторая половина склейки: текста нет, но физически это проба — ждёт ввода.
        if (row.split && row.raw === "") {
            merged.push({ index: row.sourceIndex, bbox: row.bbox, expected: 2 });
            wordClass.set(row.sourceIndex, "sample");
            continue;
        }
        const n = normalizeToken(row.clean, validPrefixes);
        const digits = (n.match(/[0-9]/g) ?? []).length;
        const letters = (n.match(/[A-Z]/g) ?? []).length;
        // Пустышки: один символ, пусто, <3 цифр, нет букв — не пробы.
        if (digits < 3 || letters === 0) {
            wordClass.set(row.sourceIndex, "noise");
            continue;
        }
        if (isScalarVariant(n, scalars)) {
            wordClass.set(row.sourceIndex, "scalar");
            continue;
        }
        wordClass.set(row.sourceIndex, "sample");
        entries.push({ index: row.sourceIndex, order: row.badge, number: n, bbox: row.bbox, confidence: row.confidence, rangeId: null });
    }
    entries.sort((a, b) => a.order - b.order);
    // Бейджи непрерывны по фактическим пробам: пустышки номер не съедают.
    entries.forEach((e, i) => {
        e.order = i + 1;
    });

    const grades = new Map<number, SampleGrade>();
    const rawOf = (i: number) => words[i]?.text ?? "";
    const cleanFormatOf = (n: string) => {
        const pf = validPrefixes.find((pp) => n.startsWith(pp));
        return pf ? /^[0-9]+$/.test(n.slice(pf.length)) : false;
    };
    const listNums = ranges
        .flatMap((r) => rangeNumbers(r).map((x) => normalizeToken(x, validPrefixes)))
        .filter(cleanFormatOf);
    const refNums = listNums.length
        ? listNums
        : entries
            .filter((e) => !tokenWasAutoCorrected(rawOf(e.index)) && e.confidence >= 0.75 && cleanFormatOf(e.number))
            .map((e) => e.number);
    const modalLen = refNums.length
        ? refNums.map((n) => n.length).sort((a, b) => a - b)[Math.floor(refNums.length / 2)]
        : 0;
    const consList = analyzeConsensus(
        entries.map((e) => ({ text: e.number, confidence: e.confidence })),
        validPrefixes,
    );
    const consByIndex = new Map(entries.map((e, i) => [e.index, consList[i]]));
    for (const e of entries) {
        const pf = validPrefixes.find((pp) => e.number.startsWith(pp));
        const tail = pf ? e.number.slice(pf.length) : null;
        const cleanFormat = tail !== null && /^[0-9]+$/.test(tail);
        // Разделители/буквы в хвосте или чужой префикс = нечитаемый номер → красный.
        if (!cleanFormat) {
            grades.set(e.index, "bad");
            continue;
        }
        if (tokenWasAutoCorrected(rawOf(e.index))) {
            grades.set(e.index, "fixed");
            continue;
        }
        if (refNums.includes(e.number) || refNums.length < 3) {
            grades.set(e.index, "ok");
            continue;
        }
        const cons = consByIndex.get(e.index);
        let consGrade: SampleGrade | null = null;
        if (cons && cons.consensus !== null) {
            if (cons.deviations === 0) consGrade = "ok";
            else if (cons.deviations > 2) consGrade = "bad";
            else consGrade = cons.consensus.includes("?") ? "attention" : "fixed";
        }
        const damage = Math.min(...refNums.slice(0, 40).map((r) => lev(e.number, r)));
        const lenDiff = Math.abs(e.number.length - modalLen);
        const listGrade: SampleGrade = listNums.length === 0 ? "ok" : damage <= 2 && lenDiff <= 2 ? "attention" : "bad";
        const sev = (g: SampleGrade) => (g === "bad" ? 3 : g === "attention" ? 2 : g === "fixed" ? 1 : 0);
        grades.set(e.index, consGrade === null ? listGrade : sev(consGrade) >= sev(listGrade) ? consGrade : listGrade);
    }

    // Связка один-к-одному: точный матч, затем терпимый; строка не переиспользуется.
    const usedWord = new Set<number>();
    const linkedRange = new Set<string>();
    for (const r of ranges) {
        for (const num of rangeNumbers(r).map((x) => normalizeToken(x, validPrefixes))) {
            let hit = entries.find((e) => !usedWord.has(e.index) && e.number === num);
            if (!hit) {
                hit = entries.find((e) => !usedWord.has(e.index) && oneEditApart(e.number, num));
            }
            if (hit) {
                usedWord.add(hit.index);
                hit.rangeId = r.id;
                linkedRange.add(r.id);
            }
        }
    }

    // Дубли по номерам списка.
    const numCount = new Map<string, number>();
    for (const r of ranges) {
        for (const num of rangeNumbers(r).map((x) => normalizeToken(x, validPrefixes))) {
            numCount.set(num, (numCount.get(num) ?? 0) + 1);
        }
    }
    const dupNumbers = new Set(
        Array.from(numCount.entries()).filter(([, c]) => c > 1).map(([n]) => n),
    );

    const rangeStatus = new Map<string, RangeStatus>();
    for (const r of ranges) {
        if (!r.prefix) {
            rangeStatus.set(r.id, "unknown");
            continue;
        }
        const nums = rangeNumbers(r).map((x) => normalizeToken(x, validPrefixes));
        if (nums.some((n) => dupNumbers.has(n))) rangeStatus.set(r.id, "duplicate");
        else if (anomalySet.has(r.id)) rangeStatus.set(r.id, "anomaly");
        else if (!linkedRange.has(r.id)) rangeStatus.set(r.id, "not-on-photo");
        else rangeStatus.set(r.id, "covered");
    }

    const missing = entries.filter((e) => e.rangeId === null).length;
    const notOnPhoto = ranges.filter((r) => rangeStatus.get(r.id) === "not-on-photo").length;
    return {
        entries,
        wordClass,
        rangeStatus,
        grades,
        merged,
        counts: {
            photo: entries.length + merged.length,
            list: ranges.length,
            missing,
            notOnPhoto,
            duplicates: dupNumbers.size,
        },
    };
}

/** Адаптер анализатора к прежним пропсам страницы/панели (один источник правды). */
export function adaptAnalyzer(
    res: AnalyzerResult,
    words: OcrWord[],
): {
    links: SampleWordLink[];
    missing: string[];
    notOnPhotoIds: string[];
    photoSamples: string[];
} {
    const links: SampleWordLink[] = res.entries
        .filter((e) => e.rangeId !== null)
        .map((e) => ({
            index: e.index,
            number: e.number,
            rangeId: e.rangeId,
            status: (res.rangeStatus.get(e.rangeId as string) === "anomaly"
                ? "anomaly"
                : "covered") as SampleWordStatus,
            bbox: e.bbox,
            grade: res.grades.get(e.index),
            text: words[e.index]?.text ?? "",
        }));
    return {
        links,
        missing: res.entries.filter((e) => e.rangeId === null).map((e) => e.number),
        notOnPhotoIds: Array.from(res.rangeStatus.entries())
            .filter(([, s]) => s === "not-on-photo")
            .map(([id]) => id),
        photoSamples: res.entries.map((e) => e.number),
    };
}