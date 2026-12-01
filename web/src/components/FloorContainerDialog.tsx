/**
 * Диалог постановки одной тары на место+ярус (zones-stack-interact).
 * Открывается кликом по «+» клетке сетки стопки.
 */
import { useEffect, useState } from "react";
import {
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    MenuItem,
    Stack,
    TextField,
    Typography,
} from "@mui/material";

import { useContainerTypes, useResearchTypes } from "../api";
import { useCreateFloorContainer } from "../api/zones";

export default function FloorContainerDialog({
    open,
    placeId,
    level,
    onClose,
    onSuccess,
}: {
    open: boolean;
    placeId: number | null;
    level: number | null;
    onClose: () => void;
    onSuccess: (msg: string) => void;
}) {
    const types = useContainerTypes();
    const research = useResearchTypes();
    const create = useCreateFloorContainer();
    const [typeId, setTypeId] = useState<string>("");
    const [nz, setNz] = useState("");
    const [rtId, setRtId] = useState<string>("");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (open) {
            setTypeId("");
            setNz("");
            setRtId("");
            setError(null);
        }
    }, [open]);

    async function submit() {
        if (placeId === null || level === null) return;
        setError(null);
        try {
            await create.mutateAsync({
                container_type: Number(typeId),
                floor_place: placeId,
                floor_level: level,
                draft_work_order_coded: nz,
                draft_research_type_id: rtId === "" ? null : Number(rtId),
            });
            onSuccess(`Тара поставлена: ярус ${level}.`);
        } catch {
            setError("Не удалось создать тару. Проверьте тип тары.");
        }
    }

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
            <DialogTitle>{`Поставить тару: ярус ${level ?? ""}`}</DialogTitle>
            <DialogContent>
                <Stack spacing={2} sx={{ mt: 1 }}>
                    <TextField
                        select
                        label="Тип тары"
                        value={typeId}
                        onChange={(e) => setTypeId(e.target.value)}
                        fullWidth
                    >
                        {(types.data ?? []).map((t) => (
                            <MenuItem key={t.id} value={String(t.id)}>{t.name}</MenuItem>
                        ))}
                    </TextField>
                    <TextField
                        label="Н/З (текущий)"
                        value={nz}
                        onChange={(e) => setNz(e.target.value)}
                        fullWidth
                    />
                    <TextField
                        select
                        label="ТИ"
                        value={rtId}
                        onChange={(e) => setRtId(e.target.value)}
                        fullWidth
                    >
                        <MenuItem value="">Без ТИ</MenuItem>
                        {(research.data ?? []).map((r) => (
                            <MenuItem key={r.id} value={String(r.id)}>{r.name}</MenuItem>
                        ))}
                    </TextField>
                    {error && <Typography color="error">{error}</Typography>}
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>Отмена</Button>
                <Button
                    variant="contained"
                    disabled={create.isPending || typeId === ""}
                    onClick={() => void submit()}
                >
                    Создать
                </Button>
            </DialogActions>
        </Dialog>
    );
}