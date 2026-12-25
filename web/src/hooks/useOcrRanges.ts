/**
 * Состояние и операции со списком проб OCR (вынесено из OcrReviewPage, fix5).
 * Поведение дословно прежнее: добавление, правка, удаление, группировка по скважинам.
 */
import { useMemo, useState } from "react";

import type { RangeEntry } from "../components/ocr/RangesTable";
import { buildSampleNumbers, parseSampleInput } from "../utils/parseSampleInput";
import { normalizeToken, rangeNumberSet } from "../utils/ocrSampleAudit";
import { duplicateCodes } from "../utils/sampleAddDialog";
import { applyBulkStatus, marksToSeqs, removeSeqs, renameSampleSeq, splitFreeRuns, type BulkMark, type PreviewMark, type SampleStatus } from "../utils/sampleRows";
import { makeAllSeqs, newRangeId } from "../utils/ocrRangeHelpers";
import { rangeOrderKey } from "../utils/wellOrder";
import type { RangeSortKey, SortDir } from "../utils/rangeSort";

interface Options {
    laboratoryPrefixes: string[];
    siteMatchPatterns: string[];
    workOrderIncoming: string;
    onError: (message: string) => void;
}

export function useOcrRanges({
    laboratoryPrefixes,
    siteMatchPatterns,
    workOrderIncoming,
    onError,
}: Options) {
    const [ranges, setRanges] = useState<RangeEntry[]>([]);
    const [rangeInput, setRangeInput] = useState("");
    const [rangeInputError, setRangeInputError] = useState<string | null>(null);
    const [editingRange, setEditingRange] = useState<RangeEntry | null>(null);
    const [parseErrors, setParseErrors] = useState<string[]>([]);
    const [sortKey, setSortKey] = useState<RangeSortKey>("badge");
    const [sortDir, setSortDir] = useState<SortDir>("asc");

    const toggleSort = (key: RangeSortKey) => {
        if (key === sortKey) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        else { setSortKey(key); setSortDir("asc"); }
    };

    const parseOpts = {
        laboratoryPrefixes,
        siteMatchPatterns,
        hasIncomingWorkOrder: workOrderIncoming.trim() !== "",
    };

    const rangesByWell = useMemo(() => {
        const map = new Map<string, RangeEntry[]>();
        for (const r of ranges) {
            const key = r.wellName ?? "__none__";
            if (!map.has(key)) map.set(key, []);
            map.get(key)!.push(r);
        }
        const entries = Array.from(map.entries()).sort((a, b) =>
            a[0].localeCompare(b[0], "ru", { numeric: true }),
        );
        for (const [, list] of entries) {
            list.sort((a, b) =>
                rangeOrderKey(a).localeCompare(rangeOrderKey(b), "ru", { numeric: true }),
            );
        }
        return entries;
    }, [ranges]);

    const addFromInput = (raw: string, marks?: Record<number, PreviewMark>): string | null => {
        const result = parseSampleInput(raw, parseOpts);
        if (!result.ok) return result.error;
        // sample-add-dialog: дубль-гард на входе — оба пути добавления (И-12 продолжение).
        const existing = rangeNumberSet(ranges);
        const dups = duplicateCodes(buildSampleNumbers(result.value), existing);
        const { sequenceFrom, sequenceTo, sequenceDigits, prefix, middle } = result.value;
        const blocked = new Set<number>();
        for (let seq = sequenceFrom; seq <= sequenceTo; seq++) {
            const code = prefix + middle + String(seq).padStart(sequenceDigits, "0");
            if (existing.has(normalizeToken(code))) blocked.add(seq);
        }
        const runs = splitFreeRuns(sequenceFrom, sequenceTo, blocked);
        if (runs.length === 0) return "Проба уже добавлена: " + dups.slice(0, 3).join(", ");
        const seqs = marksToSeqs(marks ?? {}, sequenceFrom, sequenceTo);
        setRanges((prev) => [
            ...prev,
            ...runs.map((run) => ({
                id: newRangeId(),
                rawInput: raw.trim(),
                ...result.value,
                sequenceFrom: run.from,
                sequenceTo: run.to,
                allSeqs: makeAllSeqs(run.from, run.to),
                skippedSeqs: seqs.skippedSeqs.filter((s) => s >= run.from && s <= run.to),
                selectedSeqs: seqs.selectedSeqs.filter((s) => s >= run.from && s <= run.to),
            })),
        ]);
        if (dups.length > 0) onError("Уже в списке, пропущены: " + dups.slice(0, 3).join(", "));
        return null;
    };

    const handleAddRange = (marks?: Record<number, PreviewMark>) => {
        const err = addFromInput(rangeInput, marks);
        if (err) {
            setRangeInputError(err);
            return;
        }
        setRangeInput("");
        setRangeInputError(null);
    };

    const handleRangeSave = (raw: string, skipped: number[], selected: number[]) => {
        if (!editingRange) return;
        const result = parseSampleInput(raw, parseOpts);
        if (!result.ok) {
            onError(result.error);
            return;
        }
        const validSkipped = skipped.filter(
            (s) => s >= result.value.sequenceFrom && s <= result.value.sequenceTo,
        );
        const validSelected = selected.filter(
            (s) => s >= result.value.sequenceFrom && s <= result.value.sequenceTo,
        );
        setRanges((prev) =>
            prev.map((r) =>
                r.id === editingRange.id
                    ? {
                        id: r.id,
                        rawInput: raw.trim(),
                        ...result.value,
                        allSeqs: makeAllSeqs(result.value.sequenceFrom, result.value.sequenceTo),
                        skippedSeqs: validSkipped,
                        selectedSeqs: validSelected,
                    }
                    : r,
            ),
        );
        setEditingRange(null);
    };

    const bulkStatus = (codes: Set<string>, mark: BulkMark) => {
        setRanges((prev) => applyBulkStatus(prev, codes, mark));
    };

    const bulkRemove = (codes: Set<string>) => {
        setRanges((prev) => removeSeqs(prev, codes));
    };

    const removeSeq = (rangeId: string, seq: number) => {
        setRanges((prev) =>
            prev
                .map((r) =>
                    r.id === rangeId
                        ? {
                            ...r,
                            allSeqs: r.allSeqs.filter((s) => s !== seq),
                            skippedSeqs: r.skippedSeqs.filter((s) => s !== seq),
                            selectedSeqs: r.selectedSeqs.filter((s) => s !== seq),
                        }
                        : r,
                )
                .filter((r) => r.allSeqs.length > 0),
        );
    };

    const setStatus = (rangeId: string, seq: number, status: SampleStatus) => {
        setRanges((prev) => {
            const r = prev.find((x) => x.id === rangeId);
            if (!r) return prev;
            const code = r.prefix + r.middle + String(seq).padStart(r.sequenceDigits, "0");
            return applyBulkStatus(prev, new Set([code]), status);
        });
    };

    const renameSample = (rangeId: string, seq: number, raw: string): string | null => {
        const result = parseSampleInput(raw, parseOpts);
        if (!result.ok) return result.error;
        if (result.value.sequenceTo !== result.value.sequenceFrom) return "Номер пробы — одна проба, не диапазон.";
        const src = ranges.find((r) => r.id === rangeId);
        if (!src) return "Диапазон не найден.";
        const oldCode = src.prefix + src.middle + String(seq).padStart(src.sequenceDigits, "0");
        const newCode = result.value.prefix + result.value.middle + String(result.value.sequenceFrom).padStart(result.value.sequenceDigits, "0");
        const existing = rangeNumberSet(ranges);
        if (normalizeToken(newCode) !== normalizeToken(oldCode) && existing.has(normalizeToken(newCode))) return "Проба уже добавлена: " + newCode;
        setRanges((prev) => renameSampleSeq(prev, rangeId, seq, result.value));
        return null;
    };

    const removeRange = (id: string) => {
        setRanges((prev) => prev.filter((r) => r.id !== id));
    };

    return {
        ranges,
        setRanges,
        rangeInput,
        setRangeInput,
        rangeInputError,
        setRangeInputError,
        editingRange,
        setEditingRange,
        parseErrors,
        setParseErrors,
        rangesByWell,
        sortKey,
        sortDir,
        toggleSort,
        handleAddRange,
        addFromInput,
        handleRangeSave,
        removeRange,
        removeSeq,
        bulkStatus,
        bulkRemove,
        setStatus,
        renameSample,
    };
}