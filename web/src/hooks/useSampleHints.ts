/**
 * Подсказки по пробам и переход к боксу на фото (6e-2-web-6, 6-c…6-e).
 * Единственный источник подсветки — activeWordIndex: клик по строке,
 * по чипу аномалии/префикса/подсказки и по слову фото пишут в него,
 * поэтому обведён ровно один бокс. activeSample остаётся для рамки строки
 * в таблице. Поиск слова терпимый: путаница OCR → один символ → хвост цифр.
 */
import {
    useMemo,
    useState,
    type Dispatch,
    type SetStateAction,
} from "react";

import type { OcrWord } from "../api/ocr";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { rangeNumbers, type SampleWordLink } from "../utils/ocrSampleAudit";
import {
    bestWordMatch,
    canonNumber,
    confusableEqual,
    findSimilarHints,
    type SampleHint,
} from "../utils/ocrSampleHints";
import { checkPrefixes, type PrefixIssue } from "../utils/samplePrefixCheck";
import { parseSampleInput } from "../utils/parseSampleInput";
import { listSampleCount, makeAllSeqs } from "../utils/ocrRangeHelpers";

export interface AnomalyChip {
    number: string;
    rangeId: string;
}

export interface CountMismatch {
    listCount: number;
    photoCount: number;
    message: string;
}

interface Options {
    ranges: RangeEntry[];
    setRanges: Dispatch<SetStateAction<RangeEntry[]>>;
    missing: string[];
    anomalyIds: string[];
    links: SampleWordLink[];
    words: OcrWord[];
    setActiveSample: (value: string | null) => void;
    setActiveField: (value: string | null) => void;
    laboratoryPrefixes: string[];
    siteMatchPatterns: string[];
    workOrderIncoming: string;
    validPrefixes: string[];
    photoSampleCount: number;
}

/** Честные счётчики: сырые строки = ждут ручной правки; не хватает = номера вне списка и вне сырых (заход 6).
 * Сравнение сырых с недостающими терпит двойников OCR (confusableEqual), иначе счётчик врёт при O/0. */
export function honestCounts(
    ranges: RangeEntry[],
    photoCount: number,
    missing: string[],
): { awaiting: number; covered: number; missingHonest: number; extra: number; parsedCount: number } {
    const raw = ranges.filter((r) => r.prefix === "");
    const rawTexts = raw.map((r) => r.rawInput);
    const missingHonest = missing.filter((m) => !rawTexts.some((x) => confusableEqual(x, m))).length;
    const parsedCount = listSampleCount(ranges.filter((r) => r.prefix !== ""));
    const covered = Math.max(0, photoCount - raw.length - missingHonest);
    const extra = Math.max(0, parsedCount - covered);
    return { awaiting: raw.length, covered, missingHonest, extra, parsedCount };
}

export function useSampleHints({
    ranges,
    setRanges,
    missing,
    anomalyIds,
    links,
    words,
    setActiveSample,
    setActiveField,
    laboratoryPrefixes,
    siteMatchPatterns,
    workOrderIncoming,
    validPrefixes,
    photoSampleCount,
}: Options) {
    const [activeWordIndex, setActiveWordIndex] = useState<number | null>(null);

    const candidates = useMemo(() => {
        const out: { number: string; rangeId: string }[] = [];
        for (const r of ranges) {
            for (const n of rangeNumbers(r)) out.push({ number: n, rangeId: r.id });
        }
        return out;
    }, [ranges]);

    const wordTexts = useMemo(() => words.map((w) => w.text), [words]);

    const hints = useMemo(
        () => findSimilarHints(missing, candidates),
        [missing, candidates],
    );

    const prefixIssues = useMemo<PrefixIssue[]>(
        () => checkPrefixes(candidates, validPrefixes),
        [candidates, validPrefixes],
    );

    const countMismatch = useMemo<CountMismatch | null>(() => {
        const hc = honestCounts(ranges, photoSampleCount, missing);
        if (photoSampleCount <= 0) return null;
        if (hc.missingHonest === 0 && hc.extra === 0) return null;
        return {
            listCount: hc.parsedCount + hc.awaiting,
            photoCount: photoSampleCount,
            message:
                "На фото проб: " + photoSampleCount + " · покрыто: " + hc.covered + " · ждут ручной правки: " + hc.awaiting + ". " +
                (hc.missingHonest > 0 ? "Не хватает: " + hc.missingHonest + " — внеси пробы с фото. " : "") +
                (hc.extra > 0 ? "Лишних: " + hc.extra + " — проверь дубли и номера, которых нет на фото." : ""),
        };
    }, [ranges, photoSampleCount, missing]);

    const anomalies = useMemo<AnomalyChip[]>(() => {
        const ids = new Set(anomalyIds);
        const out: AnomalyChip[] = [];
        for (const r of ranges) {
            if (!ids.has(r.id)) continue;
            const nums = rangeNumbers(r);
            if (nums.length === 0) continue; // сырые строки — в панель ошибок разбора, не в чипы аномалий
        out.push({ number: nums[0], rangeId: r.id });
        }
        return out;
    }, [ranges, anomalyIds]);


    /** Обвести ОДИН бокс и подсветить строку номером из списка. */
    const highlight = (index: number, listNumber: string) => {
        setActiveWordIndex(index >= 0 ? index : null);
        setActiveSample(listNumber);
        setActiveField("sample");
    };

    /** Клик по слову на фото — обводим именно его. */
    const focusWord = (index: number, number: string) => {
        highlight(index, number);
    };

    /** Снять выбор слова: подсветка полей снова работает по activeField. */
    const clearFocus = () => {
        setActiveWordIndex(null);
    };

    /** Найти слово на фото по номеру — терпимо к ошибкам OCR. */
    const focusNumber = (number: string) => {
        const target = canonNumber(number);
        const link = links.find((l) => canonNumber(l.number) === target);
        if (link) {
            highlight(link.index, number);
            return;
        }
        highlight(bestWordMatch(number, wordTexts), number);
    };

    /** Клик по строке списка или по чипу — один бокс, без «двойной» обводки. */
    const focusRange = (rangeId: string) => {
        const row = ranges.find((r) => r.id === rangeId);
        const listNumber = row ? (rangeNumbers(row)[0] ?? "") : "";
        const link = links.find((l) => l.rangeId === rangeId);
        if (link) {
            highlight(link.index, listNumber || link.number);
            return;
        }
        if (!listNumber) return;
        highlight(bestWordMatch(listNumber, wordTexts), listNumber);
    };

    /** Исправить номер строки на номер с фото — проба найдётся, лишняя уйдёт. */
    const fixHint = (hint: SampleHint) => {
        const parsed = parseSampleInput(hint.missing, {
            laboratoryPrefixes,
            siteMatchPatterns,
            hasIncomingWorkOrder: workOrderIncoming.trim() !== "",
        });
        if (!parsed.ok) return;
        const v = parsed.value;
        const inRange = (s: number) => s >= v.sequenceFrom && s <= v.sequenceTo;
        setRanges((prev) =>
            prev.map((r) =>
                r.id === hint.rangeId
                    ? {
                        ...r,
                        rawInput: hint.missing,
                        ...v,
                        allSeqs: makeAllSeqs(v.sequenceFrom, v.sequenceTo),
                        skippedSeqs: r.skippedSeqs.filter(inRange),
                        selectedSeqs: r.selectedSeqs.filter(inRange),
                    }
                    : r,
            ),
        );
        highlight(bestWordMatch(hint.missing, wordTexts), hint.missing);
    };

    return {
        hints,
        anomalies,
        prefixIssues,
        countMismatch,
        activeWordIndex,
        focusWord,
        clearFocus,
        focusRange,
        focusNumber,
        fixHint,
    };
}