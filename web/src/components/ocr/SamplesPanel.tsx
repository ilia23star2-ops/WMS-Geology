/**
 * Вкладка «Пробы» (6e-2-web-fix7): счётчики, ввод диапазона, таблица на всю
 * высоту колонки и алерты аудита. Слева фото остаётся sticky — сверять удобно.
 * 6e-2-web-6: аномалии чипами и подсказки «похоже на ошибку OCR» с переходом
 * к мини-зоне на фото и исправлением номера.
 */
import type { MutableRefObject } from "react";
import { Box, Typography } from "@mui/material";

import type { SampleAudit, SampleWordLink } from "../../utils/ocrSampleAudit";
import type { SampleHint } from "../../utils/ocrSampleHints";
import type { AnomalyChip, CountMismatch } from "../../hooks/useSampleHints";
import type { PrefixIssue } from "../../utils/samplePrefixCheck";
import type { RangeEntry } from "./RangesTable";
import RangesTable from "./RangesTable";
import SampleInputBar from "./SampleInputBar";
import AuditAlerts from "./AuditAlerts";

export default function SamplesPanel({
    rangesCount,
    audit,
    parseErrors,
    rangeInput,
    onRangeInputChange,
    rangeInputError,
    baseSampleOptions,
    suggestionsLoading,
    onAddRange,
    onFocusInput,
    onBlurInput,
    rangesByWell,
    anomalySet,
    notOnPhotoSet,
    duplicateSet,
    linksByRange,
    numbersByRange,
    orderByCode,
    sortKey,
    sortDir,
    onSort,
    existingIds,
    existingNumbers,
    activeSample,
    rowRefs,
    anomalies,
    hints,
    prefixIssues,
    countMismatch,
    onRowClick,
    onEdit,
    onRemoveSeq,
    reasonsByRange,
    hasSessionCell,
    onAnomalyClick,
    onHintView,
    onHintFix,
    onPrefixClick,
    merged,
    onMergedClick,
    onMissingHighlight,
}: {
    rangesCount: number;
    audit: SampleAudit;
    parseErrors: string[];
    rangeInput: string;
    onRangeInputChange: (value: string) => void;
    rangeInputError: string | null;
    baseSampleOptions: string[];
    suggestionsLoading: boolean;
    onAddRange: () => void;
    onFocusInput: () => void;
    onBlurInput: () => void;
    rangesByWell: [string, RangeEntry[]][];
    anomalySet: Set<string>;
    notOnPhotoSet: Set<string>;
    duplicateSet: Set<string>;
    linksByRange: Map<string, SampleWordLink[]>;
    numbersByRange: Map<string, string[]>;
    orderByCode?: Map<string, number>;
    sortKey: "badge" | "tail3" | "well";
    sortDir: "asc" | "desc";
    onSort: (key: "badge" | "tail3" | "well") => void;
    existingIds: Set<string>;
    existingNumbers: string[];
    activeSample: string | null;
    rowRefs: MutableRefObject<Map<string, HTMLTableRowElement | null>>;
    anomalies: AnomalyChip[];
    hints: SampleHint[];
    prefixIssues: PrefixIssue[];
    countMismatch: CountMismatch | null;
    onRowClick: (rangeId: string) => void;
    onEdit: (range: RangeEntry) => void;
    onRemoveSeq: (rangeId: string, seq: number) => void;
    reasonsByRange: Map<string, string[]>;
    hasSessionCell: boolean;
    onAnomalyClick: (rangeId: string) => void;
    onHintView: (rangeId: string) => void;
    onHintFix: (hint: SampleHint) => void;
    onPrefixClick: (rangeId: string) => void;
    merged: { index: number; bbox: number[][]; expected: number }[];
    onMergedClick: (wordIndex: number) => void;
    onMissingHighlight: (number: string) => void;
}) {
    return (
        <>
            <Box>
                <Typography variant="subtitle1">Пробы ({rangesCount})</Typography>
                <Typography variant="caption" color="text.secondary">
                    На фото распознано: {audit.photoSamples.length} · в списке: {rangesCount}
                    {parseErrors.length > 0 && " · ждут ручной правки: " + parseErrors.length}
                    {audit.duplicateNumbers.length > 0 && ` · дублей: ${audit.duplicateNumbers.length}`}
                    {audit.notOnPhotoIds.length > 0 && ` · нет на фото: ${audit.notOnPhotoIds.length}`}
                    {hints.length > 0 && ` · похожих на ошибку OCR: ${hints.length}`}
                </Typography>
            </Box>

            <SampleInputBar
                value={rangeInput}
                onChange={onRangeInputChange}
                options={baseSampleOptions}
                loading={suggestionsLoading}
                error={rangeInputError}
                onAdd={onAddRange}
                onFocus={onFocusInput}
                onBlur={onBlurInput}
            />

            {rangesCount > 0 && (
                <RangesTable
                    rangesByWell={rangesByWell}
                    anomalySet={anomalySet}
                    notOnPhotoSet={notOnPhotoSet}
                    duplicateSet={duplicateSet}
                    linksByRange={linksByRange}
                    orderByCode={orderByCode}
                    sortKey={sortKey}
                    sortDir={sortDir}
                    onSort={onSort}
                    existingIds={existingIds}
                    activeSample={activeSample}
                    rowRefs={rowRefs}
                    onRowClick={onRowClick}
                    onEdit={onEdit}
                    onRemoveSeq={onRemoveSeq}
                    reasonsByRange={reasonsByRange}
                    hasSessionCell={hasSessionCell}
                    maxHeight="calc(100vh - 430px)"
                />
            )}

            <AuditAlerts
                missing={audit.missing}
                anomalies={anomalies}
                hints={hints}
                prefixIssues={prefixIssues}
                countMismatch={countMismatch}
                parseErrors={parseErrors}
                duplicates={audit.duplicateNumbers}
                notOnPhotoNumbers={audit.notOnPhotoIds.flatMap(
                    (rid) => numbersByRange.get(rid) ?? [],
                )}
                onMissingClick={onMissingHighlight}
                onAnomalyClick={onAnomalyClick}
                onHintView={onHintView}
                onHintFix={onHintFix}
                onPrefixClick={onPrefixClick}
                existing={existingNumbers}
                merged={merged}
                onMergedClick={onMergedClick}
            />
        </>
    );
}