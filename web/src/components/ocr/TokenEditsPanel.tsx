/**
 * Свёрнутая панель исправленных OCR-токенов (panel-collapse, заход 2).
 * Подзаход confirm-free-1: подтверждения убраны (решение 1.141).
 * По умолчанию одна строка-заголовок со счётчиками (всего/авто/вручную);
 * раскрытие по клику — чипы «было → стало», вердикты относительно фото,
 * крестик отката. Фото остаётся источником правды.
 */
import { useState } from "react";
import { Alert, Box, Chip, IconButton, Stack, Typography } from "@mui/material";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

import type { WordEdit } from "../../utils/ocrTokenEdits";
import type { EditVerdict } from "../../utils/ocrEditVerdict";
import { editPanelCounts } from "../../utils/panelCounts";

const SEVERITY_COLOR = { info: "#00838F", warning: "#EF6C00", error: "#C62828" } as const;

export default function TokenEditsPanel({ edits, verdicts, acknowledged, onRevert }: {
    edits: WordEdit[];
    verdicts: Map<number, EditVerdict>;
    acknowledged: Set<number>;
    onRevert: (index: number) => void;
}) {
    const [open, setOpen] = useState(false);
    if (edits.length === 0) return null;
    const counts = editPanelCounts(edits, verdicts, acknowledged);
    const severity = "info";
    return (
        <Alert severity={severity}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>
                    {"Правки слов: " + counts.total + " · авто " + counts.auto + " · вручную " + counts.manual}
                </Typography>
                <IconButton size="small" aria-label={open ? "Свернуть" : "Раскрыть"} onClick={() => setOpen(!open)}>
                    {open ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                </IconButton>
            </Box>
            {open && (
                <Stack spacing={0.75} sx={{ mt: 1 }}>
                    {edits.map((e) => {
                        const v = verdicts.get(e.index);
                        const color = v ? SEVERITY_COLOR[v.severity] : SEVERITY_COLOR.info;
                        return (
                            <Box key={e.index} sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.75 }}>
                                <Chip size="small" variant="outlined" label={e.original + " → " + e.text} onDelete={() => onRevert(e.index)}
                                    sx={{ borderColor: color, color, fontFamily: "monospace", fontWeight: 400 }} />
                                <Typography variant="caption" sx={{ color }}>
                                    {v?.message}
                                </Typography>
                            </Box>
                        );
                    })}
                </Stack>
            )}
        </Alert>
    );
}
