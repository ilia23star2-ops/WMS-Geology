/**
 * Таблица проб OCR: каждый диапазон развёрнут в строки проб
 * (sample-range-expand). Колонка «Статус»: размещена / ожидает размещения /
 * выбрана / отсутствует; у выбранных — галочка, как в предпросмотре фото.
 * Клик по строке — переход к боксу на фото; цвета проблем прежние (fix6).
 */
import { Fragment, type MutableRefObject } from "react";
import {
    Box,
    Checkbox,
    Chip,
    IconButton,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    TableSortLabel,
    Tooltip,
    Typography,
} from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";

import type { ParsedSampleRange } from "../../utils/parseSampleInput";
import type { SampleWordLink } from "../../utils/ocrSampleAudit";
import { SAMPLE_STATUS_LABEL, type SampleStatus } from "../../utils/sampleRows";
import { rangeBadgeLabel } from "../../utils/rangeLabel";
import { sampleGradeColor } from "../../utils/ocrRangeHelpers";
import { STATUS_COLORS } from "./ImageWithBboxes";

/** fix6: цвета статусов, которых нет на фото (они только у строк списка). */
const DUPLICATE_COLOR = "#C62828";
const EXISTING_COLOR = "#1E88E5";

export interface RangeEntry extends ParsedSampleRange {
    id: string;
    rawInput: string;
    allSeqs: number[];
    skippedSeqs: number[];
    selectedSeqs: number[];
}

/** Статус пробы: пометки диапазона → отсутствие/выбор, иначе размещение сессии. */
export function sampleStatusOf(
    range: RangeEntry,
    seq: number,
    hasSessionCell: boolean,
): SampleStatus {
    if (range.skippedSeqs.includes(seq)) return "missing";
    if (range.selectedSeqs.includes(seq)) return "selected";
    return hasSessionCell ? "placed" : "awaiting";
}

export default function RangesTable({
    rangesByWell,
    anomalySet,
    notOnPhotoSet,
    duplicateSet,
    linksByRange,
    orderByCode,
    sortKey,
    sortDir,
    onSort,
    existingIds,
    activeSample,
    rowRefs,
    onRowClick,
    onEdit,
    onRemoveSeq,
    reasonsByRange,
    badgeByCode,
    selectedCodes,
    onToggleSelect,
    onToggleAll,
    hasSessionCell,
    maxHeight,
}: {
    rangesByWell: [string, RangeEntry[]][];
    anomalySet: Set<string>;
    notOnPhotoSet: Set<string>;
    duplicateSet: Set<string>;
    linksByRange: Map<string, SampleWordLink[]>;
    orderByCode?: Map<string, number>;
    sortKey: "badge" | "tail3" | "well";
    sortDir: "asc" | "desc";
    onSort: (key: "badge" | "tail3" | "well") => void;
    existingIds?: Set<string>;
    activeSample: string | null;
    rowRefs: MutableRefObject<Map<string, HTMLTableRowElement | null>>;
    onRowClick: (rangeId: string) => void;
    onEdit: (range: RangeEntry) => void;
    onRemoveSeq: (rangeId: string, seq: number) => void;
    reasonsByRange?: Map<string, string[]>;
    badgeByCode?: Map<string, number>;
    selectedCodes: Set<string>;
    onToggleSelect: (code: string) => void;
    onToggleAll: () => void;
    hasSessionCell: boolean;
    maxHeight?: number | string;
}) {
    const visibleCodes = rangesByWell.flatMap(([, rs]) =>
        rs.flatMap((r) => r.allSeqs.map((seq) => `${r.prefix}${r.middle}${String(seq).padStart(r.sequenceDigits, "0")}`)),
    );
    const allSelected = visibleCodes.length > 0 && visibleCodes.every((c) => selectedCodes.has(c));
    const someSelected = visibleCodes.some((c) => selectedCodes.has(c));
    return (
        <Box sx={{ maxHeight: maxHeight ?? 340, overflow: "auto" }}>
            <Table size="small" stickyHeader>
                <TableHead>
                    <TableRow>
                        <TableCell padding="checkbox">
                            <Checkbox size="small" checked={allSelected} indeterminate={someSelected && !allSelected} onChange={onToggleAll} />
                        </TableCell>
                        <TableCell sx={{ width: 52 }}>
                            <TableSortLabel active={sortKey === "badge"} direction={sortKey === "badge" ? sortDir : "asc"} onClick={() => onSort("badge")}>№</TableSortLabel>
                        </TableCell>
                        <TableCell>
                            <TableSortLabel active={sortKey === "tail3"} direction={sortKey === "tail3" ? sortDir : "asc"} onClick={() => onSort("tail3")}>Проба</TableSortLabel>
                        </TableCell>
                        <TableCell>Статус</TableCell>
                        <TableCell>
                            <TableSortLabel active={sortKey === "well"} direction={sortKey === "well" ? sortDir : "asc"} onClick={() => onSort("well")}>Скважина</TableSortLabel>
                        </TableCell>
                        <TableCell align="right"></TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {rangesByWell.map(([wellKey, wellRanges]) => (
                        <Fragment key={wellKey}>
                            <TableRow>
                                <TableCell colSpan={6} sx={{ bgcolor: "action.hover", fontWeight: 600, fontSize: "0.85rem" }}>
                                    {wellKey === "__none__" ? "Без скважины (шифрованные)" : `Скважина: ${wellKey}`}
                                </TableCell>
                            </TableRow>
                            {wellRanges.map((r) => {
                                const isDuplicate = duplicateSet.has(r.id);
                                const isAnomaly = anomalySet.has(r.id);
                                const isNotOnPhoto = notOnPhotoSet.has(r.id);
                                const isExisting = existingIds?.has(r.id) ?? false;
                                const rowLinks = linksByRange.get(r.id) ?? [];
                                const grade = rowLinks[0]?.grade;
                                const problemColor =
                                    isDuplicate || isAnomaly || isNotOnPhoto || r.prefix === ""
                                        ? DUPLICATE_COLOR
                                        : isExisting
                                            ? EXISTING_COLOR
                                            : grade
                                                ? sampleGradeColor(grade)
                                                : rowLinks.length > 0
                                                    ? STATUS_COLORS.covered
                                                    : null;
                                return r.allSeqs.map((seq, seqIdx) => {
                                    const code = `${r.prefix}${r.middle}${String(seq).padStart(r.sequenceDigits, "0")}`;
                                    const status = sampleStatusOf(r, seq, hasSessionCell);
                                    const order = orderByCode?.get(code);
                                    const manualBadge = badgeByCode?.get(code);
                                    const badge = order != null ? rangeBadgeLabel([order]) : manualBadge != null ? String(manualBadge) : rangeBadgeLabel([]);
                                    const isActive = activeSample === code;
                                    const reasons = reasonsByRange?.get(r.id) ?? [];
                                    return (
                                        <TableRow
                                            key={`${r.id}:${seq}`}
                                            ref={
                                                seqIdx === 0
                                                    ? (el) => {
                                                        rowRefs.current.set(r.id, el);
                                                    }
                                                    : undefined
                                            }
                                            onClick={() => onRowClick(r.id)}
                                            sx={{
                                                cursor: "pointer",
                                                bgcolor: problemColor ? `${problemColor}1F` : undefined,
                                                boxShadow: isActive
                                                    ? `inset 0 0 0 2px ${problemColor ?? "#1E88E5"}`
                                                    : undefined,
                                                "&:hover": {
                                                    bgcolor: problemColor ? `${problemColor}33` : "action.hover",
                                                },
                                            }}
                                        >
                                            <TableCell padding="checkbox">
                                                <Checkbox size="small" checked={selectedCodes.has(code)} onClick={(e) => e.stopPropagation()} onChange={() => onToggleSelect(code)} />
                                            </TableCell>
                                            <TableCell sx={{ width: 52 }}>
                                                <span style={{ display: "inline-block", minWidth: 20, textAlign: "center", borderRadius: 999, background: "#1E3A5F", color: "#fff", fontSize: "0.65rem", fontWeight: 700, padding: "0 5px" }}>{badge}</span>
                                            </TableCell>
                                            <TableCell>
                                                <Tooltip title={reasons.length > 0 ? reasons.join("; ") : "Клик ведёт к боксу на фото"}>
                                                <Typography
                                                    variant="body2"
                                                    sx={{
                                                        fontFamily: "monospace",
                                                        color: problemColor ?? "text.primary",
                                                        fontWeight: isDuplicate || isAnomaly ? 700 : 400,
                                                    }}
                                                >
                                                    {code}
                                                </Typography>
                                                </Tooltip>
                                            </TableCell>
                                            <TableCell>
                                                <Chip
                                                    size="small"
                                                    icon={status === "selected" ? <CheckIcon /> : undefined}
                                                    label={SAMPLE_STATUS_LABEL[status]}
                                                    color={
                                                        status === "selected"
                                                            ? "success"
                                                            : status === "missing"
                                                                ? "error"
                                                                : "default"
                                                    }
                                                    variant={status === "awaiting" ? "outlined" : "filled"}
                                                />
                                            </TableCell>
                                            <TableCell>{r.wellName ?? "—"}</TableCell>
                                            <TableCell align="right">
                                                <Tooltip title="Редактировать диапазон">
                                                    <IconButton
                                                        size="small"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onEdit(r);
                                                        }}
                                                    >
                                                        <EditIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Удалить пробу">
                                                    <IconButton
                                                        size="small"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onRemoveSeq(r.id, seq);
                                                        }}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>
                                        </TableRow>
                                    );
                                });
                            })}
                        </Fragment>
                    ))}
                </TableBody>
            </Table>
        </Box>
    );
}