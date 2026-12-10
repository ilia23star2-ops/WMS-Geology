/**
 * Единый анализатор проб (ocr-sample-fixloop, заход 3).
 *
 * Один источник правды для окраски строк, панели «Проблемы» и счётчиков:
 *  - классифицирует каждое слово фото (проба / скаляр / шум);
 *  - считает ТОЛЬКО пробы и нумерует их в порядке чтения (сверху вниз по
 *    колонке, колонки слева направо);
 *  - связывает слово фото и номер списка ОДИН-К-ОДНОМУ (точный матч
 *    приоритетнее терпимого, слово не переиспользуется);
 *  - даёт единый статус диапазона и согласованные счётчики.
 * Чистая логика, без UI — покрывается тестами.
 */
import type { OcrWord } from "../api/ocr";
import {
    collectPhotoTokens,
    isScalarVariant,
    normalizeToken,
    oneEditApart,
    rangeNumbers,
    type AuditContext,
    type AuditRange,
    type SampleWordLink,
    type SampleWordStatus,
} from "./ocrSampleAudit";
import { preNormalize } from "./samplePreNormalize";

export type WordClass = "sample" | "scalar" | "noise";
export type RangeStatus = "duplicate" | "anomaly" | "not-on-photo" | "covered" | "unknown";

export interface SampleEntry {
    index: number;
    order: number;
    number: string;
    bbox: number[][];
    rangeId: string | null;
}

export interface AnalyzerResult {
    entries: SampleEntry[];
    wordClass: Map<number, WordClass>;
    rangeStatus: Map<string, RangeStatus>;
    merged: { index: number; bbox: number[][]; expected: number }[];
    counts: {
        photo: number;
        list: number;
        missing: number;
        notOnPhoto: number;
        duplicates: number;
    };
}

function center(w: OcrWord): { cx: number; cy: number; wd: number } {
    const xs = (w.bbox ?? []).map((p) => p[0]);
    const ys = (w.bbox ?? []).map((p) => p[1]);
    const x0 = xs.length ? Math.min(...xs) : 0;
    const x1 = xs.length ? Math.max(...xs) : 0;
    const y0 = ys.length ? Math.min(...ys) : 0;
    const y1 = ys.length ? Math.max(...ys) : 0;
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, wd: Math.max(1, x1 - x0) };
}

/** Порядок чтения: колонки слева направо, внутри колонки сверху вниз. */
function readingOrder(items: { index: number; c: ReturnType<typeof center> }[]): number[] {
    if (items.length === 0) return [];
    const widths = items.map((i) => i.c.wd).sort((a, b) => a - b);
    const gap = widths[Math.floor(widths.length / 2)] ?? 1;
    const byX = [...items].sort((a, b) => a.c.cx - b.c.cx);
    const columns: { index: number; c: ReturnType<typeof center> }[][] = [];
    for (const it of byX) {
        const last = columns[columns.length - 1];
        const prev = last ? last[last.length - 1] : null;
        if (!prev || it.c.cx - prev.c.cx > gap) columns.push([it]);
        else last.push(it);
    }
    const order: number[] = [];
    let n = 1;
    for (const col of columns) {
        col.sort((a, b) => a.c.cy - b.c.cy);
        for (const it of col) order[it.index] = n++;
    }
    return order;
}

export function analyzeSamples(
    words: OcrWord[],
    ranges: AuditRange[],
    validPrefixes: string[] = [],
    ctx?: AuditContext,
    anomalyIds: string[] = [],
): AnalyzerResult {
    const cleanedWords = (words ?? []).map((w) => ({
        ...w,
        text: preNormalize(w.text ?? "", validPrefixes).clean,
    }));
    const photoSet = new Set(collectPhotoTokens(cleanedWords, validPrefixes, ctx));
    const scalars = new Set(
        (ctx?.scalars ?? []).map((s) => normalizeToken(s ?? "", validPrefixes)).filter(Boolean),
    );
    const anomalySet = new Set(anomalyIds);

    const wordClass = new Map<number, WordClass>();
    const sampleIdx: { index: number; c: ReturnType<typeof center>; number: string }[] = [];
    cleanedWords.forEach((w, index) => {
        const n = normalizeToken(w.text ?? "", validPrefixes);
        if (n && photoSet.has(n)) {
            wordClass.set(index, "sample");
            sampleIdx.push({ index, c: center(w), number: n });
        } else if (n && isScalarVariant(n, scalars)) {
            wordClass.set(index, "scalar");
        } else {
            wordClass.set(index, "noise");
        }
    });

    const order = readingOrder(sampleIdx);
    const entries: SampleEntry[] = sampleIdx.map((s) => ({
        index: s.index,
        order: order[s.index] ?? 0,
        number: s.number,
        bbox: words[s.index].bbox ?? [],
        rangeId: null,
    }));
    entries.sort((a, b) => a.order - b.order);

    // Связка один-к-одному: точный матч, затем терпимый; слово не переиспользуется.
    const usedWord = new Set<number>();
    const linkedRange = new Set<string>();
    for (const r of ranges) {
        for (const num of rangeNumbers(r).map((x) => normalizeToken(x, validPrefixes))) {
            let hit = entries.find((e) => !usedWord.has(e.index) && e.number === num);
            if (!hit) {
                hit = entries.find(
                    (e) => !usedWord.has(e.index) && oneEditApart(e.number, num),
                );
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

    const heights = entries
        .map((e) => {
            const ys = (e.bbox ?? []).map((p) => p[1]);
            return ys.length ? Math.max(...ys) - Math.min(...ys) : 0;
        })
        .filter((h) => h > 0)
        .sort((a, b) => a - b);
    const lower = heights.slice(0, Math.ceil(heights.length / 2));
    const pitch = lower.length ? lower[Math.floor(lower.length / 2)] : 0;
    const merged = entries
        .filter((e) => {
            const ys = (e.bbox ?? []).map((p) => p[1]);
            const h = ys.length ? Math.max(...ys) - Math.min(...ys) : 0;
            return pitch > 0 && h > pitch * 1.6;
        })
        .map((e) => ({ index: e.index, bbox: e.bbox, expected: 2 }));
    const mergedExtra = merged.reduce((s, m) => s + (m.expected - 1), 0);
    const missing = entries.filter((e) => e.rangeId === null).length;
    const notOnPhoto = ranges.filter((r) => rangeStatus.get(r.id) === "not-on-photo").length;
    return {
        entries,
        wordClass,
        rangeStatus,
        merged,
        counts: {
            photo: entries.length + mergedExtra,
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
