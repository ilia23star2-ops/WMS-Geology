/**
 * Карточка места напольного хранения (place-card-web).
 * Шапка: Стопка K · ряд R · зона Z + легенда адреса; ниже — тары стопки
 * по уровням: открыть / переместить / убрать с места.
 * «Убрать с места» = снятие с хранения (НЕ удаление из БД): тара возвращается
 * в «Ожидает размещения», стопка уплотняется (floor-stack-gravity).
 */
import { useState } from "react";
import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Tooltip,
    Typography,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import PlaceIcon from "@mui/icons-material/Place";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import { useQueryClient } from "@tanstack/react-query";

import { useUpdateContainer } from "../api";
import { useZoneScheme } from "../api/zones";
import ContainerDetailDialog from "./ContainerDetailDialog";
import PlaceContainerDialog from "./PlaceContainerDialog";

export default function PlaceCardDialog({
    open,
    zoneId,
    placeId,
    roomName,
    onClose,
}: {
    open: boolean;
    zoneId: number | null;
    placeId: number | null;
    roomName: string;
    onClose: () => void;
}) {
    const qc = useQueryClient();
    const scheme = useZoneScheme(open ? zoneId : null);
    const update = useUpdateContainer();
    const [detailId, setDetailId] = useState<number | null>(null);
    const [moveIds, setMoveIds] = useState<number[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const row = scheme.data?.rows.find((r) => r.places.some((p) => p.id === placeId)) ?? null;
    const place = row?.places.find((p) => p.id === placeId) ?? null;
    const levels = place?.levels ?? [];

    async function handleRemove(containerId: number, label: string) {
        const ok = window.confirm(
            `Убрать тару ${label} со стопки ${place?.code}? Она вернётся в статус «Ожидает размещения».`,
        );
        if (!ok) return;
        try {
            await update.mutateAsync({
                id: containerId,
                payload: { floor_place: null, floor_level: null, status: "PENDING_PLACEMENT" },
            });
            void qc.invalidateQueries();
        } catch {
            setError("Не удалось убрать тару с места.");
        }
    }

    if (!open || zoneId === null || placeId === null) return null;

    return (
        <>
            <Dialog open={open && detailId === null && moveIds === null} onClose={onClose} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ pb: 1 }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                        <Inventory2Icon color="action" />
                        <Box sx={{ flexGrow: 1 }}>
                            <Typography variant="h6" component="div">
                                {`${roomName} / ${scheme.data?.code ?? "…"} / ${row?.code ?? "…"} / ${place?.code ?? "…"}`}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Комната / Зона / Ряд / Стопка
                            </Typography>
                        </Box>
                    </Stack>
                </DialogTitle>
                <DialogContent dividers sx={{ p: 0 }}>
                    {error && <Alert severity="error" sx={{ m: 2 }}>{error}</Alert>}
                    {scheme.isLoading ? (
                        <Typography sx={{ p: 2 }}>Загрузка стопки…</Typography>
                    ) : !place ? (
                        <Alert severity="warning" sx={{ m: 2 }}>Место не найдено.</Alert>
                    ) : levels.length === 0 ? (
                        <Alert severity="info" sx={{ m: 2 }}>В стопке пока нет тар.</Alert>
                    ) : (
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Ярус</TableCell>
                                    <TableCell>Тара</TableCell>
                                    <TableCell>Н/З · ТИ</TableCell>
                                    <TableCell align="right">Действия</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {levels.map((l) => (
                                    <TableRow key={l.container_id} hover>
                                        <TableCell>{l.level}</TableCell>
                                        <TableCell sx={{ fontFamily: "monospace" }}>{l.number ?? `#${l.container_id}`}</TableCell>
                                        <TableCell>{`${l.nz ?? "Без Н/З"} · ${l.research ?? "Без ТИ"}`}</TableCell>
                                        <TableCell align="right" sx={{ py: 0.5 }}>
                                            <Stack direction="row" spacing={0.5} sx={{ justifyContent: "flex-end" }}>
                                                <Tooltip title="Открыть">
                                                    <IconButton size="small" onClick={() => setDetailId(l.container_id)}>
                                                        <VisibilityIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Переместить">
                                                    <IconButton size="small" color="primary" onClick={() => setMoveIds([l.container_id])}>
                                                        <PlaceIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Убрать с места">
                                                    <IconButton
                                                        size="small"
                                                        color="error"
                                                        disabled={update.isPending}
                                                        onClick={() => void handleRemove(l.container_id, l.number ?? `#${l.container_id}`)}
                                                    >
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </Stack>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose}>Закрыть</Button>
                </DialogActions>
            </Dialog>

            {detailId !== null && (
                <ContainerDetailDialog open={true} containerId={detailId} onClose={() => setDetailId(null)} />
            )}
            {moveIds !== null && (
                <PlaceContainerDialog
                    open={true}
                    containerIds={moveIds}
                    onClose={() => setMoveIds(null)}
                    onSuccess={() => {
                        setMoveIds(null);
                        void qc.invalidateQueries();
                    }}
                />
            )}
        </>
    );
}
