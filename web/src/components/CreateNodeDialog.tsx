/**
 * Единый диалог создания узла из «+» комнаты (web-create-ux).
 * Выбор: Стеллаж (секции×ярусы×ячейки авто) или Зона (ряды×стопки авто).
 * Подписи понятные: номер/обозначение + куда попадёт; родитель — комната.
 */
import { useEffect, useState } from "react";
import {
    Alert,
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
import { useCreateCell, useCreateRack, useCreateSection, useCreateTier } from "../api";
import { useCreateFloorPlace, useCreateZone, useCreateZoneRow } from "../api/zones";
import { buildCreatePlan, childAddress } from "../utils/topologyCreatePlan";

export interface CreateNodeRoom {
    id: number;
    name: string;
    kind: "rack" | "zone";
}

export default function CreateNodeDialog({
    open,
    room,
    onClose,
    onSuccess,
}: {
    open: boolean;
    room: CreateNodeRoom | null;
    onClose: () => void;
    onSuccess: (msg: string) => void;
}) {
    const createRack = useCreateRack();
    const createSection = useCreateSection();
    const createTier = useCreateTier();
    const createCell = useCreateCell();
    const createZone = useCreateZone();
    const createRow = useCreateZoneRow();
    const createPlace = useCreateFloorPlace();
    const [kind, setKind] = useState<"rack" | "zone">("rack");
    const [code, setCode] = useState("");
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [sections, setSections] = useState("1");
    const [tiers, setTiers] = useState("4");
    const [cells, setCells] = useState("3");
    const [rows, setRows] = useState("1");
    const [places, setPlaces] = useState("1");
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (open && room) {
            setKind(room.kind);
            setCode("");
            setName("");
            setDescription("");
            setSections("1");
            setTiers("4");
            setCells("3");
            setRows("1");
            setPlaces("1");
            setError(null);
        }
    }, [open, room]);

    const busy =
        createRack.isPending || createSection.isPending || createTier.isPending
        || createCell.isPending || createZone.isPending || createRow.isPending
        || createPlace.isPending;

    const num = (s: string) => {
        const v = Number.parseInt(s, 10);
        return Number.isFinite(v) && v > 0 ? Math.min(v, 50) : 0;
    };

    async function submit() {
        if (!room) return;
        setError(null);
        const c = code.trim();
        if (!c) {
            setError("Заполните номер/обозначение.");
            return;
        }
        try {
            if (kind === "rack") {
                const rack = await createRack.mutateAsync({ room: room.id, code: c, description });
                const steps = buildCreatePlan("rack", { sections: num(sections), tiers: num(tiers), cells: num(cells) });
                const ids: number[] = [rack.id];
                const prefixOf: string[] = [];
                const base = childAddress(room.name, c);
                for (const st of steps) {
                    const parent = st.parentStep === -1 ? ids[0] : ids[1 + st.parentStep];
                    const parentPrefix = st.parentStep === -1 ? base : prefixOf[st.parentStep];
                    let createdId: number;
                    if (st.kind === "section") {
                        const r = await createSection.mutateAsync({ rack: parent, code: st.code, description: "" });
                        createdId = r.id;
                    } else if (st.kind === "tier") {
                        const r = await createTier.mutateAsync({ section: parent, code: st.code, level_number: null, description: "" });
                        createdId = r.id;
                    } else {
                        const r = await createCell.mutateAsync({ tier: parent, code: st.code, full_address: childAddress(parentPrefix, st.code), cell_type: "STANDARD", qr_code: null, is_active: true });
                        createdId = r.id;
                    }
                    ids.push(createdId);
                    prefixOf.push(childAddress(parentPrefix, st.code));
                }
                onSuccess(`Стеллаж «${c}» создан (+ секции/ярусы/ячейки).`);
            } else {
                const zone = await createZone.mutateAsync({ room: room.id, code: c, name, description });
                const r = num(rows);
                const p = num(places);
                for (let i = 0; i < r; i++) {
                    const row = await createRow.mutateAsync({ zone: zone.id, code: String(i + 1), orientation: "horizontal" });
                    for (let j = 0; j < p; j++) {
                        await createPlace.mutateAsync({ row: row.id, code: j + 1 });
                    }
                }
                onSuccess(`Зона «${c}» создана (+ ряды/стопки).`);
            }
            onClose();
        } catch {
            setError("Не удалось создать. Проверьте номер (уникален в комнате).");
        }
    }

    if (!room) return null;

    return (
        <Dialog open={open} onClose={busy ? undefined : onClose} maxWidth="sm" fullWidth>
            <DialogTitle>{`Создать в комнате «${room.name}»`}</DialogTitle>
            <DialogContent>
                <Stack spacing={2} sx={{ mt: 1 }}>
                    {error && <Alert severity="error">{error}</Alert>}
                    <TextField
                        select
                        label="Что создаём"
                        value={kind}
                        onChange={(e) => setKind(e.target.value as "rack" | "zone")}
                        fullWidth
                    >
                        <MenuItem value="rack">Стеллаж (секции, ярусы, ячейки)</MenuItem>
                        <MenuItem value="zone">Зона напольного хранения (ряды, стопки)</MenuItem>
                    </TextField>
                    <TextField
                        label={kind === "rack" ? "Номер стеллажа" : "Обозначение зоны"}
                        helperText={kind === "rack" ? "Попадёт в адрес и на схему: Стеллаж <номер>" : "Попадёт в адрес зоны и на схему"}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        fullWidth
                    />
                    {kind === "zone" && (
                        <TextField label="Название зоны" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
                    )}
                    {kind === "rack" ? (
                        <Stack direction="row" spacing={1}>
                            <TextField label="Секций" type="number" value={sections} onChange={(e) => setSections(e.target.value)} fullWidth />
                            <TextField label="Ярусов в секции" type="number" value={tiers} onChange={(e) => setTiers(e.target.value)} fullWidth />
                            <TextField label="Ячеек на ярус" type="number" value={cells} onChange={(e) => setCells(e.target.value)} fullWidth />
                        </Stack>
                    ) : (
                        <Stack direction="row" spacing={1}>
                            <TextField label="Рядов" type="number" value={rows} onChange={(e) => setRows(e.target.value)} fullWidth />
                            <TextField label="Стопок в ряду" type="number" value={places} onChange={(e) => setPlaces(e.target.value)} fullWidth />
                        </Stack>
                    )}
                    <Typography variant="caption" color="text.secondary">
                        {kind === "rack" ? "Дети создаются сразу: секции → ярусы → ячейки с адресами из пути." : "Дети создаются сразу: ряды → стопки."}
                    </Typography>
                    <TextField label="Описание" value={description} onChange={(e) => setDescription(e.target.value)} fullWidth multiline minRows={2} />
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose} disabled={busy}>Отмена</Button>
                <Button variant="contained" onClick={() => void submit()} disabled={busy || code.trim() === ""}>
                    {busy ? "Создаём..." : "Создать"}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
