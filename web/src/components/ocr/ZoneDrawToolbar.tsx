/**
 * Полоса разметки зон (6e-2-web-5, +авто-зоны 5-c; zones-ui 2026-12-23).
 * Живёт НАД фото и не перекрывает кадр. Раскрыта: «Авто-зоны» + счётчики,
 * чипы зон короткими метками в одну строку, проверка одной строкой.
 * Свёрнута — одна строка. Редкое (режим рисования, тип зоны, возврат, очистка,
 * подробная проверка по зонам) — под «ещё».
 */
import {
    Alert,
    Box,
    Button,
    Chip,
    IconButton,
    MenuItem,
    LinearProgress,
    Stack,
    Switch,
    TextField,
    Tooltip,
    Typography,
} from "@mui/material";
import AutoFixHighIcon from "@mui/icons-material/AutoFixHigh";
import RefreshIcon from "@mui/icons-material/Refresh";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import TuneIcon from "@mui/icons-material/Tune";
import { useState } from "react";
import { formatRereadNotice, useRereadZone } from "../../api/ocrZones";
import { formatZoneValidation, missingRequiredZones } from "../../utils/zoneValidate";
import { zonePanelSummary } from "../../utils/zonePanelSummary";

import { OCR_ZONE_LABELS, type OcrZoneType } from "../../api/ocr";
import type { ZoneDrawing } from "../../hooks/useZoneDrawing";
import { ZONE_COLORS } from "./ImageWithBboxes";

const TYPE_ORDER: OcrZoneType[] = [
    "sample",
    "container_number",
    "work_order_coded",
    "work_order_incoming",
    "research_type",
    "site",
    "well",
];

/** Короткие метки чипов: полная подпись — в подсказке. */
const ZONE_SHORT: Record<string, string> = {
    work_order_coded: "Н/З",
    work_order_incoming: "Вх",
    container_number: "Тара",
    research_type: "ТИ",
    sample: "Пробы",
    well: "Скв",
    site: "Уч",
};

export default function ZoneDrawToolbar({ drawing, taskId }: { drawing: ZoneDrawing; taskId: number }) {
    const reread = useRereadZone(taskId);
    const [rereadNotice, setRereadNotice] = useState<string | null>(null);
    const [collapsed, setCollapsed] = useState(false);
    const [more, setMore] = useState(false);
    const validationNotice = formatZoneValidation(
        drawing.validation,
        drawing.zones.map((z, i) => (i + 1) + ". " + OCR_ZONE_LABELS[z.type]),
    );
    const drawingOn = drawing.mode === "draw";
    const missing = missingRequiredZones(drawing.presence);
    const present = drawing.presence.filter((p) => p.present).length;
    const summary = zonePanelSummary({
        zones: drawing.zones.length,
        previewCount: drawing.previewCount,
        dirty: drawing.dirty,
        saving: drawing.saving,
        savedCount: drawing.savedCount,
    });
    return (
        <Box
            sx={{
                mb: 1,
                px: 1,
                py: 0.5,
                border: "1px solid",
                borderColor: drawingOn ? "#00838F" : "divider",
                borderRadius: 1,
                bgcolor: drawingOn ? "rgba(0,131,143,0.06)" : undefined,
            }}
        >
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 0.5 }}>
                <Tooltip title={collapsed ? "Развернуть полосу зон" : "Свернуть полосу зон"}>
                    <IconButton
                        size="small"
                        onClick={() => setCollapsed(!collapsed)}
                        aria-label={collapsed ? "Развернуть полосу зон" : "Свернуть полосу зон"}
                    >
                        {collapsed ? <ExpandMoreIcon fontSize="small" /> : <ExpandLessIcon fontSize="small" />}
                    </IconButton>
                </Tooltip>
                <Tooltip title="Собрать зоны по словам OCR: метки этикетки и колонки проб">
                    <span>
                        {collapsed ? (
                            <IconButton size="small" onClick={drawing.autoDetect} disabled={!drawing.hasWords} aria-label="Авто-зоны">
                                <AutoFixHighIcon fontSize="small" />
                            </IconButton>
                        ) : (
                            <Button
                                size="small"
                                variant="outlined"
                                startIcon={<AutoFixHighIcon />}
                                onClick={drawing.autoDetect}
                                disabled={!drawing.hasWords}
                                sx={{ textTransform: "none", borderColor: "#00838F", color: "#00838F" }}
                            >
                                Авто-зоны
                            </Button>
                        )}
                    </span>
                </Tooltip>
                <Typography variant="caption" color="text.secondary" sx={{ fontFamily: "monospace" }}>
                    {summary}
                </Typography>
                {!collapsed && (
                    <Tooltip title="Режим рисования, тип зоны, возврат, очистка, подробная проверка">
                        <IconButton size="small" onClick={() => setMore(!more)} aria-label="Дополнительные действия с зонами">
                            <TuneIcon fontSize="small" />
                        </IconButton>
                    </Tooltip>
                )}
            </Stack>

            {!collapsed && drawing.zones.length > 0 && (
                <Stack direction="row" spacing={0.25} sx={{ mt: 0.5, alignItems: "center", flexWrap: "wrap", rowGap: 0.25 }}>
                    {drawing.zones.map((z, i) => {
                        const color = ZONE_COLORS[z.type] ?? "#1E3A5F";
                        return (
                            <Stack key={z.type + "-" + i} direction="row" spacing={0} sx={{ alignItems: "center" }}>
                                <Tooltip title={OCR_ZONE_LABELS[z.type] + " — клик меняет тип, крестик удаляет"}>
                                    <Chip
                                        size="small"
                                        variant="outlined"
                                        label={`${i + 1}. ${ZONE_SHORT[z.type] ?? OCR_ZONE_LABELS[z.type]}${z.source === "manual" ? " ✎" : ""}`}
                                        onDelete={() => drawing.removeZone(i)}
                                        onClick={() => drawing.changeType(i, drawing.type)}
                                        sx={{ borderColor: color, color, fontWeight: 600 }}
                                    />
                                </Tooltip>
                                <Tooltip title="Перечитать зону через OCR">
                                    <IconButton
                                        size="small"
                                        disabled={reread.isPending}
                                        onClick={() => reread.mutate(i, {
                                            onSuccess: (d) => {
                                                drawing.applyReread(z.type, d);
                                                setRereadNotice(formatRereadNotice(OCR_ZONE_LABELS[z.type], d));
                                            },
                                            onError: (e) => setRereadNotice("Ошибка перечтения: " + String(e)),
                                        })}
                                    >
                                        <RefreshIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </Stack>
                        );
                    })}
                </Stack>
            )}

            {!collapsed && (
                <Stack direction="row" spacing={0.5} sx={{ mt: 0.5, alignItems: "center", flexWrap: "wrap", rowGap: 0.25 }}>
                    <Chip
                        size="small"
                        variant="outlined"
                        color={missing.length > 0 ? "warning" : "success"}
                        label={(missing.length > 0 ? "✗ " : "✓ ") + present + "/" + drawing.presence.length}
                    />
                    {missing.length > 0 && (
                        <Typography variant="caption" color="warning.main">
                            {"нет: " + missing.map((t) => OCR_ZONE_LABELS[t as keyof typeof OCR_ZONE_LABELS]).join(", ")}
                        </Typography>
                    )}
                    {validationNotice && (
                        <Typography variant="caption" color="text.secondary">
                            {validationNotice}
                        </Typography>
                    )}
                </Stack>
            )}

            {!collapsed && more && (
                <Stack direction="row" spacing={1} sx={{ mt: 0.75, alignItems: "center", flexWrap: "wrap", rowGap: 0.75 }}>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                        <Switch
                            size="small"
                            checked={drawingOn}
                            onChange={(e) => drawing.setMode(e.target.checked ? "draw" : "view")}
                            slotProps={{ input: { "aria-label": "Режим рисования зон" } }}
                        />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Рисовать зоны
                        </Typography>
                    </Stack>
                    <TextField
                        select
                        size="small"
                        label="Тип зоны"
                        value={drawing.type}
                        onChange={(e) => drawing.setType(e.target.value as OcrZoneType)}
                        disabled={!drawingOn}
                        sx={{ minWidth: 170 }}
                    >
                        {TYPE_ORDER.map((t) => (
                            <MenuItem key={t} value={t}>
                                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                                    <Box sx={{ width: 10, height: 10, borderRadius: "2px", bgcolor: ZONE_COLORS[t] ?? "#1E3A5F" }} />
                                    <span>{OCR_ZONE_LABELS[t]}</span>
                                </Stack>
                            </MenuItem>
                        ))}
                    </TextField>
                    <Tooltip title="Вернуть разметку, пришедшую с фото">
                        <span>
                            <Button size="small" onClick={drawing.reset} disabled={!drawing.dirty} sx={{ textTransform: "none" }}>
                                Вернуть исходные
                            </Button>
                        </span>
                    </Tooltip>
                    <Button
                        size="small"
                        color="error"
                        onClick={drawing.clear}
                        disabled={drawing.zones.length === 0}
                        sx={{ textTransform: "none" }}
                    >
                        Очистить
                    </Button>
                    <Stack direction="row" spacing={0.5} sx={{ flexBasis: "100%", flexWrap: "wrap", gap: 0.5 }}>
                        {drawing.presence.map((p) => (
                            <Chip
                                key={p.type}
                                size="small"
                                variant="outlined"
                                color={p.present ? "success" : "default"}
                                label={(p.present ? "✓ " : "✗ ") + OCR_ZONE_LABELS[p.type as keyof typeof OCR_ZONE_LABELS]}
                            />
                        ))}
                    </Stack>
                    <Typography variant="caption" color="text.secondary" sx={{ flexBasis: "100%" }}>
                        {drawingOn
                            ? "Тяни мышью по фото — рамка станет зоной выбранного типа. Клик по чипу зоны меняет её тип, крестик удаляет."
                            : "«Авто-зоны» соберёт разметку по распознанным словам, режим рисования — вручную, когда OCR промахнулся."}
                    </Typography>
                </Stack>
            )}

            {(drawing.applying || drawing.saving || drawing.dirty) && (
                <LinearProgress sx={{ mt: 0.5, height: 2 }} />
            )}
            {!collapsed && rereadNotice && (
                <Alert severity="info" sx={{ mt: 0.5, py: 0 }} onClose={() => setRereadNotice(null)}>
                    {rereadNotice}
                </Alert>
            )}
            {!collapsed && drawing.notice && (
                <Alert severity="success" sx={{ mt: 0.5, py: 0 }}>
                    {drawing.notice}
                </Alert>
            )}
            {drawing.error && (
                <Alert severity="error" sx={{ mt: 0.5, py: 0 }}>
                    {drawing.error}
                </Alert>
            )}
        </Box>
    );
}