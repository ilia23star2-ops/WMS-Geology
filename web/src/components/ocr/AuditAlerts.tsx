/**
 * Компактная панель «Проблемы» (ocr-sample-fixloop, заход 2).
 *
 * Одна липкая свёртываемая панель вместо восьми простыней-алертов.
 * Дедуп по приоритету: номер занимает только первую (самую вероятную) группу;
 * порядок — сначала корректность OCR (подсказки, missing, не разобрано),
 * затем списочные (префикс, аномалии, нет на фото). Дубли и расхождение
 * количества — отдельные баннеры-блокеры, в счётчик проблем не входят.
 * Все прежние колбэки сохранены — SamplesPanel и страница не меняются.
 * Цвета/обводка/раскладка, откат, клавиатура и клик-в-редактор — заход 3.
 */
import { useState } from "react";
import { Alert, Box, Button, Chip, Collapse, Stack, Typography } from "@mui/material";

import { STATUS_COLORS } from "./ImageWithBboxes";
import { normalizeToken } from "../../utils/ocrSampleAudit";
import { PROBLEM_RULES } from "../../utils/sampleProblemRules";
import type { SampleHint } from "../../utils/ocrSampleHints";
import type { PrefixIssue } from "../../utils/samplePrefixCheck";
import type { AnomalyChip, CountMismatch } from "../../hooks/useSampleHints";

const DUPLICATE_COLOR = "#C62828";
const NOT_ON_PHOTO_COLOR = "#546E7A";
const HINT_COLOR = "#EF6C00";
const PREFIX_COLOR = "#8E24AA";
const PARSE_COLOR = "#5D4037";
const CHIP_COLOR = "#455A64";
const EXISTING_COLOR = "#1E88E5";

interface Item {
    key: string;
    label: string;
    color: string;
    mono?: boolean;
    italic?: boolean;
    onClick?: () => void;
    fixLabel?: string;
    onFix?: () => void;
}

interface Group {
    key: string;
    title: string;
    color: string;
    note?: string;
    items: Item[];
    actionLabel?: string;
    onAction?: () => void;
}

/** Оставить только элементы, чьи номера ещё не заняты более приоритетной группой. */
function take<T>(arr: T[], keys: (t: T) => string[], seen: Set<string>): T[] {
    return arr.filter((t) => {
        const ks = keys(t).map((k) => normalizeToken(k ?? "").replace(/[^A-Z0-9]/g, ""));
        if (ks.some((k) => k && seen.has(k))) return false;
        ks.forEach((k) => k && seen.add(k));
        return true;
    });
}

function ItemChip({ it }: { it: Item }) {
    return (
        <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.25 }}>
            <Chip
                size="small"
                variant="outlined"
                label={it.label}
                onClick={it.onClick}
                sx={{
                    borderColor: CHIP_COLOR,
                    color: CHIP_COLOR,
                    fontFamily: it.mono ? "monospace" : undefined,
                    fontStyle: it.italic ? "italic" : undefined,
                    fontWeight: 700,
                }}
            />
            {it.fixLabel && it.onFix && (
                <Button
                    size="small"
                    variant="outlined"
                    color="warning"
                    sx={{ py: 0, minWidth: 0, textTransform: "none" }}
                    onClick={it.onFix}
                >
                    {it.fixLabel}
                </Button>
            )}
        </Box>
    );
}

export default function AuditAlerts({
    missing,
    anomalies,
    hints,
    prefixIssues,
    countMismatch,
    parseErrors,
    duplicates,
    notOnPhotoNumbers,
    onMissingClick,
    onAnomalyClick,
    onHintView,
    onHintFix,
    onPrefixClick,
    existing,
    merged,
    onMergedClick,
}: {
    missing: string[];
    anomalies: AnomalyChip[];
    hints: SampleHint[];
    prefixIssues: PrefixIssue[];
    countMismatch: CountMismatch | null;
    parseErrors: string[];
    duplicates: string[];
    notOnPhotoNumbers: string[];
    onMissingClick: (number: string) => void;
    onAnomalyClick: (rangeId: string) => void;
    onHintView: (rangeId: string) => void;
    onHintFix: (hint: SampleHint) => void;
    onPrefixClick: (rangeId: string) => void;
    existing?: string[];
    merged: { index: number; bbox: number[][]; expected: number }[];
    onMergedClick: (wordIndex: number) => void;
}) {
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const toggle = (key: string) =>
        setExpanded((e) => ({ ...e, [key]: !e[key] }));

    const seen = new Set<string>();
    const hintItems = take(hints, (h) => [h.candidate, h.missing], seen).map((h) => ({
        key: h.rangeId + h.missing,
        label: `${h.candidate} → ${h.missing}`,
        color: HINT_COLOR,
        mono: true,
        onClick: () => onHintView(h.rangeId),
        fixLabel: "Исправить",
        onFix: () => onHintFix(h),
    }));
    const canonKey = (s: string) => normalizeToken(s ?? "").replace(/[^A-Z0-9]/g, "");
    const parseKeys = new Set(parseErrors.map(canonKey));
    const prefixKeys = new Set(prefixIssues.map((p) => canonKey(p.number)));
    const existingKeys = new Set((existing ?? []).map(canonKey));
    const existingItems = take(existing ?? [], (e) => [e], seen).map((e) => ({
        key: e,
        label: e,
        color: EXISTING_COLOR,
        mono: true,
        onClick: () => onMissingClick(e),
    }));
    const missingItems = take(
        missing.filter((m) => !parseKeys.has(canonKey(m)) && !prefixKeys.has(canonKey(m)) && !existingKeys.has(canonKey(m))),
        (m) => [m],
        seen,
    ).map((m) => ({
        key: m,
        label: m,
        color: STATUS_COLORS.missing,
        mono: true,
        onClick: () => onMissingClick(m),
    }));
    const parseItems = take(parseErrors, (e) => [e], seen).map((e) => ({
        key: e,
        label: e,
        color: PARSE_COLOR,
        mono: true,
    }));
    const prefixItems = take(prefixIssues, (p) => [p.number], seen).map((p) => ({
        key: p.rangeId + p.number,
        label: `${p.number}${p.prefix ? ` · ${p.prefix}` : " · без префикса"}`,
        color: PREFIX_COLOR,
        mono: true,
        onClick: () => onPrefixClick(p.rangeId),
    }));
    const anomalyItems = take(anomalies, (a) => [a.number], seen).map((a) => ({
        key: a.rangeId,
        label: `⚠ ${a.number}`,
        color: STATUS_COLORS.anomaly,
        mono: true,
        onClick: () => onAnomalyClick(a.rangeId),
    }));
    const notOnPhotoItems = take(notOnPhotoNumbers, (n) => [n], seen).map((n) => ({
        key: n,
        label: n,
        color: NOT_ON_PHOTO_COLOR,
        italic: true,
    }));

    const MR = PROBLEM_RULES.find((r) => r.id === "merged-rows") ?? PROBLEM_RULES[0];
    const groups: Group[] = [
        {
            key: "merged",
            title: MR.title,
            color: MR.color,
            note: "Один bbox накрывает две строки — введи обе пробы вручную.",
            items: merged.map((m) => ({
                key: "m" + m.index,
                label: "#" + m.index + " · ожидает " + m.expected,
                color: MR.color,
                mono: true,
                onClick: () => onMergedClick(m.index),
            })),
        },
        {
            key: "hints",
            title: "Похоже на ошибку OCR",
            color: HINT_COLOR,
            actionLabel: hintItems.length > 0 ? `Исправить все (${hintItems.length})` : undefined,
            onAction:
                hintItems.length > 0
                    ? () => take(hints, (h) => [h.candidate, h.missing], new Set()).forEach((h) => onHintFix(h))
                    : undefined,
            items: hintItems,
        },
        {
            key: "existing",
            title: "Уже в БД",
            color: EXISTING_COLOR,
            note: "Пробы уже существуют в БД — повторно не создаются.",
            items: existingItems,
        },
        {
            key: "missing",
            title: "Есть на фото, нет в списке",
            color: STATUS_COLORS.missing,
            items: missingItems,
        },
        {
            key: "parse",
            title: "Не разобрано",
            color: PARSE_COLOR,
            items: parseItems,
        },
        {
            key: "prefix",
            title: "Префикс не из справочника",
            color: PREFIX_COLOR,
            items: prefixItems,
        },
        {
            key: "anomalies",
            title: "Выбиваются из основной группы",
            color: STATUS_COLORS.anomaly,
            items: anomalyItems,
        },
        {
            key: "notOnPhoto",
            title: "Есть в списке, нет на фото",
            color: NOT_ON_PHOTO_COLOR,
            items: notOnPhotoItems,
        },
    ];

    const total = groups.reduce((s, g) => s + g.items.length, 0);
    if (total === 0 && !countMismatch && duplicates.length === 0) return null;

    return (
        <Box
            sx={{
                position: "sticky",
                top: 0,
                zIndex: 2,
                bgcolor: "background.paper",
                pt: 1,
                pb: 1,
                borderBottom: 1,
                borderColor: "divider",
            }}
        >
            <Typography variant="subtitle2">Проблемы: {total}</Typography>
            {duplicates.length > 0 && (
                <Alert severity="error" sx={{ py: 0, mt: 0.5 }}>
                    Дубли проб в списке ({duplicates.length}): один номер нельзя добавить дважды —
                    удали лишнюю строку, подтверждение заблокировано.
                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mt: 0.5 }}>
                        {duplicates.map((d) => (
                            <Chip
                                key={d}
                                size="small"
                                variant="outlined"
                                label={d}
                                sx={{ borderColor: DUPLICATE_COLOR, color: DUPLICATE_COLOR, fontWeight: 700 }}
                            />
                        ))}
                    </Box>
                </Alert>
            )}
            {countMismatch && (
                <Alert severity="warning" sx={{ py: 0, mt: 0.5 }}>
                    {countMismatch.message}
                </Alert>
            )}
            <Stack spacing={0.75} sx={{ mt: 0.75 }}>
                {groups.map((g) =>
                    g.items.length === 0 ? null : (
                        <Box key={g.key} sx={{ borderLeft: 3, borderColor: g.color, pl: 1 }}>
                            <Box
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 0.75,
                                    flexWrap: "wrap",
                                }}
                            >
                                <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                    {g.title}
                                </Typography>
                                <Chip
                                    size="small"
                                    label={g.items.length}
                                    sx={{
                                        bgcolor: g.color,
                                        color: "#fff",
                                        fontWeight: 700,
                                        height: 20,
                                    }}
                                />
                                {g.items.slice(0, 2).map((it) => (
                                    <ItemChip key={it.key} it={it} />
                                ))}
                                {g.items.length > 2 && (
                                    <Button
                                        size="small"
                                        sx={{ py: 0, minWidth: 0, textTransform: "none" }}
                                        onClick={() => toggle(g.key)}
                                    >
                                        {expanded[g.key]
                                            ? "скрыть"
                                            : `ещё ${g.items.length - 2}`}
                                    </Button>
                                )}
                                {g.actionLabel && g.onAction && (
                                    <Button
                                        size="small"
                                        variant="outlined"
                                        color="warning"
                                        sx={{ py: 0, minWidth: 0, textTransform: "none" }}
                                        onClick={g.onAction}
                                    >
                                        {g.actionLabel}
                                    </Button>
                                )}
                            </Box>
                            {g.note && (
                                <Typography variant="caption" color="text.secondary">
                                    {g.note}
                                </Typography>
                            )}
                            <Collapse in={!!expanded[g.key]}>
                                <Box
                                    sx={{
                                        display: "flex",
                                        flexWrap: "wrap",
                                        gap: 0.5,
                                        mt: 0.5,
                                    }}
                                >
                                    {g.items.slice(2).map((it) => (
                                        <ItemChip key={it.key} it={it} />
                                    ))}
                                </Box>
                            </Collapse>
                        </Box>
                    ),
                )}
            </Stack>
        </Box>
    );
}