/**
 * Свёрнутая панель исправленных OCR-токенов (panel-collapse, заход 2).
 * По умолчанию одна строка-заголовок со счётчиками (всего/авто/вручную/
 * не подтверждено); раскрытие по клику — чипы «было → стало», вердикты
 * относительно фото, «Подтвердить» для расхождений, крестик отката.
 * Фото остаётся источником правды.
 */
import { useState } from "react";
import { Alert, Box, Button, Chip, IconButton, Stack, Typography } from "@mui/material";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

import type { WordEdit } from "../../utils/ocrTokenEdits";
import { needsConfirmation, type EditVerdict } from "../../utils/ocrEditVerdict";
import { editPanelCounts } from "../../utils/panelCounts";

const SEVERITY_COLOR = { info: "#00838F", warning: "#EF6C00", error: "#C62828" } as const;

export default function TokenEditsPanel({ edits, verdicts, acknowledged, onRevert, onAcknowledge }: {
    edits: WordEdit[];
    verdicts: Map<number, EditVerdict>;
    acknowledged: Set<number>;
    onRevert: (index: number) => void;
    onAcknowledge: (index: number) => void;
}) {
    const [open, setOpen] = useState(false);
    if (edits.length === 0) return null;
    const counts = editPanelCounts(edits, verdicts, acknowledged);
    const severity = counts.pending > 0 ? "error" : "info";
    return (
        <Alert severity={severity}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }}>
                    {"Правки слов: " + counts.total + " · авто " + counts.auto + " · вручную " + counts.manual + " · не подтверждено " + counts.pending}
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
                        const mustConfirm = !!v && needsConfirmation(v);
                        const done = acknowledged.has(e.index);
                        return (
                            <Box key={e.index} sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.75 }}>
                                <Chip size="small" variant="outlined" label={e.original + " → " + e.text} onDelete={() => onRevert(e.index)}
                                    sx={{ borderColor: color, color, fontFamily: "monospace", fontWeight: mustConfirm && !done ? 700 : 400 }} />
                                <Typography variant="caption" sx={{ color }}>
                                    {done && mustConfirm ? "подтверждено вручную" : v?.message}
                                </Typography>
                                {mustConfirm && !done && (
                                    <Button size="small" variant="outlined" color="error" onClick={() => onAcknowledge(e.index)}
                                        sx={{ py: 0, minWidth: 0, textTransform: "none" }}>
                                        Подтвердить
                                    </Button>
                                )}
                            </Box>
                        );
                    })}
                </Stack>
            )}
        </Alert>
    );
}