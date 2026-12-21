/**
 * Экран выученных правил OCR (learned-ui, 2026-12-21).
 *
 * Таблица всех пар «буква→цифра» со счётчиком и статусом; сброс —
 * POST char-rules/<id>/reset/ (hit_count=0, без миграции).
 * UI не покрывается юнит-тестами (§12.3): контракт на backend, поведение — device-check.
 */
import { useCallback, useEffect, useState } from "react";
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
    Paper,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";

import { apiClient } from "../api/client";

interface CharRule {
    id: number;
    from: string;
    to: string;
    hit_count: number;
    applied: boolean;
    created_by: string | null;
    created_at: string;
    last_used_at: string | null;
}

export default function LearnedRulesPage() {
    const [rules, setRules] = useState<CharRule[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState<CharRule | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await apiClient.get("/ocr/char-rules/");
            setRules((res.data?.rules ?? []) as CharRule[]);
        } catch {
            setError("Не удалось загрузить правила");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    async function confirmReset() {
        if (!pending) return;
        setBusy(true);
        try {
            const res = await apiClient.post(
                `/ocr/char-rules/${pending.id}/reset/`,
            );
            setRules((res.data?.rules ?? []) as CharRule[]);
            setPending(null);
        } catch {
            setError("Не удалось сбросить правило");
        } finally {
            setBusy(false);
        }
    }

    return (
        <Stack spacing={2}>
            <Stack
                direction="row"
                sx={{ alignItems: "center", justifyContent: "space-between" }}
            >
                <Typography variant="h2">Выученные правила OCR</Typography>
                <Button startIcon={<RefreshIcon />} onClick={() => void load()}>
                    Обновить
                </Button>
            </Stack>
            {error && <Alert severity="error">{error}</Alert>}
            {loading ? (
                <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
                    <CircularProgress />
                </Box>
            ) : (
                <Paper sx={{ overflow: "auto" }}>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Буква</TableCell>
                                <TableCell>Цифра</TableCell>
                                <TableCell>Подтверждений</TableCell>
                                <TableCell>Статус</TableCell>
                                <TableCell>Автор</TableCell>
                                <TableCell>Создано</TableCell>
                                <TableCell align="right">Действия</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {rules.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7}>
                                        Правил пока нет: пары появляются после
                                        второго подтверждения оператором.
                                    </TableCell>
                                </TableRow>
                            )}
                            {rules.map((r) => (
                                <TableRow key={r.id} selected={r.applied}>
                                    <TableCell sx={{ fontWeight: 700 }}>
                                        {r.from}
                                    </TableCell>
                                    <TableCell sx={{ fontWeight: 700 }}>
                                        {r.to}
                                    </TableCell>
                                    <TableCell>{r.hit_count}</TableCell>
                                    <TableCell>
                                        <Chip
                                            size="small"
                                            color={r.applied ? "success" : "default"}
                                            label={r.applied ? "применена" : "копится"}
                                        />
                                    </TableCell>
                                    <TableCell>{r.created_by ?? "—"}</TableCell>
                                    <TableCell>
                                        {new Date(r.created_at).toLocaleDateString("ru-RU")}
                                    </TableCell>
                                    <TableCell align="right">
                                        <Button
                                            size="small"
                                            color="warning"
                                            disabled={r.hit_count === 0}
                                            onClick={() => setPending(r)}
                                        >
                                            Сбросить
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Paper>
            )}
            <Dialog open={pending !== null} onClose={() => setPending(null)}>
                <DialogTitle>
                    Сбросить правило {pending?.from} → {pending?.to}?
                </DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Счётчик подтверждений обнулится, пара упадёт ниже порога и
                        перестанет применяться при разборе. Строка сохранится —
                        история не теряется.
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setPending(null)} disabled={busy}>
                        Отмена
                    </Button>
                    <Button
                        color="warning"
                        onClick={() => void confirmReset()}
                        disabled={busy}
                    >
                        Сбросить
                    </Button>
                </DialogActions>
            </Dialog>
        </Stack>
    );
}