/**
 * Вкладка «Пробы» (6e-2-web-fix7): счётчики, ввод диапазона, таблица на всю
 * высоту колонки и алерты аудита. Слева фото остаётся sticky — сверять удобно.
 * 6e-2-web-6: аномалии чипами и подсказки «похоже на ошибку OCR» с переходом
 * к мини-зоне на фото и исправлением номера.
 */
import { useEffect, useMemo, useState, type MutableRefObject } from "react";
import { Box, Button, IconButton, MenuItem, TextField, Tooltip, Typography } from "@mui/material";
import ClearIcon from "@mui/icons-material/Clear";
import DeleteIcon from "@mui/icons-material/Delete";

import type { SampleAudit, SampleWordLink } from "../../utils/ocrSampleAudit";
import type { SampleHint } from "../../utils/ocrSampleHints";
import type { AnomalyChip, CountMismatch } from "../../hooks/useSampleHints";
import type { PrefixIssue } from "../../utils/samplePrefixCheck";
import type { RangeEntry } from "./RangesTable";
import RangesTable from "./RangesTable";
import SampleInputBar from "./SampleInputBar";
import { parseSampleInput } from "../../utils/parseSampleInput";
import { expandRangeToSamples, SAMPLE_STATUS_LABEL, type BulkMark, type PreviewMark, type SampleStatus } from "../../utils/sampleRows";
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
    parseOptions,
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
    onBulkStatus,
    onBulkRemove,
    selectedCodes,
    onToggleSelect,
    onToggleAll,
    onClearSelection,
    reasonsByRange,
    badgeByCode,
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
    onAddRange: (marks?: Record<number, PreviewMark>) => void;
    parseOptions: { laboratoryPrefixes: string[]; siteMatchPatterns: string[]; hasIncomingWorkOrder: boolean };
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
    onEdit: (range: RangeEntry, seq: number) => void;
    onRemoveSeq: (rangeId: string, seq: number) => void;
    onBulkStatus: (codes: Set<string>, mark: BulkMark) => void;
    onBulkRemove: (codes: Set<string>) => void;
    selectedCodes: Set<string>;
    onToggleSelect: (code: string) => void;
    onToggleAll: () => void;
    onClearSelection: () => void;
    reasonsByRange: Map<string, string[]>;
    badgeByCode?: Map<string, number>;
    hasSessionCell: boolean;
    onAnomalyClick: (rangeId: string) => void;
    onHintView: (rangeId: string) => void;
    onHintFix: (hint: SampleHint) => void;
    onPrefixClick: (rangeId: string) => void;
    merged: { index: number; bbox: number[][]; expected: number }[];
    onMergedClick: (wordIndex: number) => void;
    onMissingHighlight: (number: string) => void;
}) {
    const [previewMarks, setPreviewMarks] = useState<Record<number, PreviewMark>>({});
    useEffect(() => { setPreviewMarks({}); }, [rangeInput]);
    const preview = useMemo(() => {
        const res = parseSampleInput(rangeInput, parseOptions);
        return res.ok ? res.value : null;
    }, [rangeInput, parseOptions]);
    const toggleMark = (seq: number, mark: PreviewMark) => {
        setPreviewMarks((prev) => {
            const next = { ...prev };
            if (next[seq] === mark) delete next[seq];
            else next[seq] = mark;
            return next;
        });
    };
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
                onAdd={() => onAddRange(previewMarks)}
                onFocus={onFocusInput}
                onBlur={onBlurInput}
            />

            {preview && preview.sequenceTo > preview.sequenceFrom && (
                <Box sx={{ maxHeight: 180, overflow: "auto", border: 1, borderColor: "divider", borderRadius: 1, p: 1 }}>
                    <Typography variant="caption" color="text.secondary">
                        Проб: {preview.sequenceTo - preview.sequenceFrom + 1} · отсутствует: {Object.values(previewMarks).filter((m) => m === "missing").length} · выбрано: {Object.values(previewMarks).filter((m) => m === "selected").length}
                    </Typography>
                    {expandRangeToSamples(preview, hasSessionCell).map((row) => (
                        <Box key={row.seq} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            <Typography variant="body2" sx={{ fontFamily: "monospace", flexGrow: 1 }}>{row.code}</Typography>
                            <Button size="small" color={previewMarks[row.seq] === "missing" ? "error" : "inherit"} onClick={() => toggleMark(row.seq, "missing")}>отсутствует</Button>
                            <Button size="small" color={previewMarks[row.seq] === "selected" ? "success" : "inherit"} onClick={() => toggleMark(row.seq, "selected")}>выбрана</Button>
                        </Box>
                    ))}
                </Box>
            )}

            {selectedCodes.size > 0 && (
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, flexWrap: "nowrap" }}>
                    <Typography variant="caption" sx={{ whiteSpace: "nowrap" }}>{selectedCodes.size} выбрано</Typography>
                    <TextField select size="small" value="" slotProps={{ select: { displayEmpty: true } }} onChange={(e) => { const v = e.target.value as SampleStatus; if (v) onBulkStatus(selectedCodes, v); }} sx={{ minWidth: 150 }}>
                        <MenuItem value="" disabled>Статус…</MenuItem>
                        {(Object.keys(SAMPLE_STATUS_LABEL) as SampleStatus[]).map((s) => (
                            <MenuItem key={s} value={s}>{SAMPLE_STATUS_LABEL[s]}</MenuItem>
                        ))}
                    </TextField>
                    <Tooltip title="Удалить выбранные">
                        <IconButton size="small" color="error" onClick={() => { onBulkRemove(selectedCodes); onClearSelection(); }}>
                            <DeleteIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Снять выбор">
                        <IconButton size="small" onClick={onClearSelection}>
                            <ClearIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Box>
            )}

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
                    badgeByCode={badgeByCode}
                    selectedCodes={selectedCodes}
                    onToggleSelect={onToggleSelect}
                    onToggleAll={onToggleAll}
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