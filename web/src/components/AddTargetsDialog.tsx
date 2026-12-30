/**
 * print-batch-topology П2б/П2в: диалог добавления целей топологии.
 *
 * Вкладки: «Стеллажи» (раскрытие в активные ячейки на сервере),
 * «Секции» (QR секции и/или все активные ячейки — раскрытие на клиенте),
 * «Ячейки» (точечный выбор), «Зоны и ряды». Выбор копится через комнаты.
 * Отправка идемпотентна: уже добавленные цели пропускаются.
 */
import { useEffect, useState } from "react";
import {
    Alert,
    Box,
    Button,
    Checkbox,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    FormControlLabel,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    Tab,
    Tabs,
    Typography,
} from "@mui/material";

import {
    apiClient,
    useAddTargets,
    useAllTiers,
    useRacks,
    useRooms,
    useSections,
    type AddTargetsResult,
    type Cell,
    type PaginatedResponse,
} from "../api";
import { useZoneRows, useZones } from "../api/zones";
import {
    EMPTY_TARGETS_SELECTION,
    buildTargetsPayload,
    resolveSectionCells,
    selectionCount,
    toggleId,
    type TargetsSelection,
} from "../utils/printTargets";
import TargetsCellsTab from "./TargetsCellsTab";

interface AddTargetsDialogProps {
    open: boolean;
    batchId: number;
    onClose: () => void;
    onSuccess: (result: AddTargetsResult) => void;
}

/** Сообщение из ответа DRF: {error} или первое поле валидации. */
function errorMessage(err: unknown): string {
    const data = (err as { response?: { data?: unknown } })?.response?.data;
    if (data && typeof data === "object") {
        const rec = data as Record<string, unknown>;
        if (typeof rec.error === "string") return rec.error;
        const first = Object.values(rec)[0];
        if (Array.isArray(first) && typeof first[0] === "string") return first[0];
        if (typeof first === "string") return first;
    }
    return "Не удалось добавить цели в партию.";
}

/** Строка-чекбокс единого вида для всех вкладок. */
function CheckRow({
    label,
    checked,
    onToggle,
}: {
    label: string;
    checked: boolean;
    onToggle: () => void;
}) {
    return (
        <FormControlLabel
            control={<Checkbox size="small" checked={checked} onChange={onToggle} />}
            label={label}
        />
    );
}

export default function AddTargetsDialog({
    open,
    batchId,
    onClose,
    onSuccess,
}: AddTargetsDialogProps) {
    const [tab, setTab] = useState(0);
    const [roomId, setRoomId] = useState<number | "">("");
    const [rackId, setRackId] = useState<number | "">("");
    const [zoneId, setZoneId] = useState<number | "">("");
    const [selection, setSelection] = useState<TargetsSelection>(
        EMPTY_TARGETS_SELECTION,
    );
    const [error, setError] = useState<string | null>(null);
    const [resolving, setResolving] = useState(false);

    const rooms = useRooms();
    const racks = useRacks(roomId === "" ? null : roomId);
    const sections = useSections(rackId === "" ? null : rackId);
    const zones = useZones();
    const zoneRows = useZoneRows();
    const allTiers = useAllTiers();
    const addMutation = useAddTargets(batchId);

    useEffect(() => {
        if (!open) {
            setTab(0);
            setRoomId("");
            setRackId("");
            setZoneId("");
            setSelection(EMPTY_TARGETS_SELECTION);
            setError(null);
            setResolving(false);
        }
    }, [open]);

    const roomZones = (zones.data ?? []).filter(
        (z) => roomId === "" || z.room === roomId,
    );
    const rowOptions = (zoneRows.data ?? []).filter((r) => r.zone === zoneId);
    const count = selectionCount(selection);
    const busy = addMutation.isPending || resolving;
    const tiersLoading =
        selection.sectionCellIds.length > 0 && allTiers.isLoading;

    function changeRoom(id: number | "") {
        setRoomId(id);
        setRackId("");
        setZoneId("");
    }

    function patchSelection(part: Partial<TargetsSelection>) {
        setSelection({ ...selection, ...part });
    }

    /** Ячейки выбранных секций: ярусы из кэша, ячейки — по API на ярус. */
    async function expandSectionCells(): Promise<number[]> {
        if (selection.sectionCellIds.length === 0) return [];
        const tiers = (allTiers.data ?? []).filter((t) =>
            selection.sectionCellIds.includes(t.section),
        );
        const responses = await Promise.all(
            tiers.map((t) =>
                apiClient.get<PaginatedResponse<Cell>>("/storage/cells/", {
                    params: { tier_id: t.id },
                }),
            ),
        );
        const cells = responses.flatMap((r) => r.data.results);
        return resolveSectionCells(
            selection.sectionCellIds,
            allTiers.data ?? [],
            cells,
        );
    }

    async function handleSubmit() {
        setError(null);
        setResolving(true);
        try {
            const expanded = await expandSectionCells();
            const payload = buildTargetsPayload(selection, expanded);
            if (Object.keys(payload).length === 0) {
                setError("В выбранных секциях нет активных ячеек.");
                return;
            }
            const result = await addMutation.mutateAsync(payload);
            onSuccess(result);
            onClose();
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setResolving(false);
        }
    }

    const summary: Array<{ label: string; n: number }> = [
        { label: "Стеллажи", n: selection.rackIds.length },
        { label: "Секции QR", n: selection.sectionIds.length },
        { label: "Секции → ячейки", n: selection.sectionCellIds.length },
        { label: "Ячейки", n: selection.cellIds.length },
        { label: "Зоны", n: selection.zoneIds.length },
        { label: "Ряды", n: selection.zoneRowIds.length },
    ].filter((s) => s.n > 0);

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>Добавить топологию в партию</DialogTitle>
            <DialogContent dividers>
                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                    <InputLabel>Комната</InputLabel>
                    <Select
                        label="Комната"
                        value={roomId}
                        onChange={(e) => changeRoom(e.target.value as number)}
                        disabled={rooms.isLoading}
                    >
                        {(rooms.data ?? []).map((r) => (
                            <MenuItem key={r.id} value={r.id}>
                                {r.name}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>

                <Tabs
                    value={tab}
                    onChange={(_e, v) => setTab(v as number)}
                    sx={{ mb: 2 }}
                >
                    <Tab label="Стеллажи" />
                    <Tab label="Секции" />
                    <Tab label="Ячейки" />
                    <Tab label="Зоны и ряды" />
                </Tabs>

                {tab === 0 && (
                    <Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                            Стеллаж добавляет все активные ячейки (раскрытие на сервере).
                        </Typography>
                        {roomId === "" && <Typography>Выберите комнату.</Typography>}
                        {roomId !== "" && racks.isLoading && <Typography>Загрузка…</Typography>}
                        {roomId !== "" && !racks.isLoading && (racks.data ?? []).length === 0 && (
                            <Typography>В комнате нет стеллажей.</Typography>
                        )}
                        {(racks.data ?? []).map((r) => (
                            <Box key={r.id}>
                                <CheckRow
                                    label={`Стеллаж ${r.code} — все ячейки`}
                                    checked={selection.rackIds.includes(r.id)}
                                    onToggle={() =>
                                        patchSelection({
                                            rackIds: toggleId(selection.rackIds, r.id),
                                        })
                                    }
                                />
                            </Box>
                        ))}
                    </Box>
                )}

                {tab === 1 && (
                    <Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                            «QR секции» печатает код самой секции; «Все активные ячейки»
                            добавляет ячейки секции. Можно отметить оба.
                        </Typography>
                        <FormControl fullWidth size="small" sx={{ mb: 2 }}>
                            <InputLabel>Стеллаж</InputLabel>
                            <Select
                                label="Стеллаж"
                                value={rackId}
                                onChange={(e) => setRackId(e.target.value as number)}
                                disabled={roomId === "" || racks.isLoading}
                            >
                                {(racks.data ?? []).map((r) => (
                                    <MenuItem key={r.id} value={r.id}>
                                        {r.code}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        {rackId === "" && <Typography>Выберите стеллаж.</Typography>}
                        {rackId !== "" && sections.isLoading && <Typography>Загрузка…</Typography>}
                        {rackId !== "" && !sections.isLoading && (sections.data ?? []).length === 0 && (
                            <Typography>В стеллаже нет секций.</Typography>
                        )}
                        {(sections.data ?? []).map((s) => (
                            <Box
                                key={s.id}
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1,
                                    flexWrap: "wrap",
                                    py: 0.5,
                                }}
                            >
                                <Typography sx={{ minWidth: 100, fontWeight: 600 }}>
                                    Секция {s.code}
                                </Typography>
                                <CheckRow
                                    label="QR секции"
                                    checked={selection.sectionIds.includes(s.id)}
                                    onToggle={() =>
                                        patchSelection({
                                            sectionIds: toggleId(selection.sectionIds, s.id),
                                        })
                                    }
                                />
                                <CheckRow
                                    label="Все активные ячейки"
                                    checked={selection.sectionCellIds.includes(s.id)}
                                    onToggle={() =>
                                        patchSelection({
                                            sectionCellIds: toggleId(
                                                selection.sectionCellIds,
                                                s.id,
                                            ),
                                        })
                                    }
                                />
                            </Box>
                        ))}
                    </Box>
                )}

                {tab === 2 && (
                    <TargetsCellsTab
                        roomId={roomId}
                        selectedCellIds={selection.cellIds}
                        onCellIdsChange={(ids) => patchSelection({ cellIds: ids })}
                    />
                )}

                {tab === 3 && (
                    <Box>
                        {zones.isLoading && <Typography>Загрузка…</Typography>}
                        {!zones.isLoading && roomZones.length === 0 && (
                            <Typography>Нет зон{roomId !== "" ? " в комнате" : ""}.</Typography>
                        )}
                        {roomZones.map((z) => (
                            <Box key={z.id}>
                                <CheckRow
                                    label={`Зона ${z.code}${z.name ? ` — ${z.name}` : ""}`}
                                    checked={selection.zoneIds.includes(z.id)}
                                    onToggle={() =>
                                        patchSelection({
                                            zoneIds: toggleId(selection.zoneIds, z.id),
                                        })
                                    }
                                />
                            </Box>
                        ))}

                        <FormControl fullWidth size="small" sx={{ mt: 2, mb: 1 }}>
                            <InputLabel>Зона (для рядов)</InputLabel>
                            <Select
                                label="Зона (для рядов)"
                                value={zoneId}
                                onChange={(e) => setZoneId(e.target.value as number)}
                                disabled={roomZones.length === 0}
                            >
                                {roomZones.map((z) => (
                                    <MenuItem key={z.id} value={z.id}>
                                        {z.code}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        {zoneId !== "" && rowOptions.length === 0 && (
                            <Typography>В зоне нет рядов.</Typography>
                        )}
                        {rowOptions.map((r) => (
                            <Box key={r.id}>
                                <CheckRow
                                    label={`Ряд ${r.code}`}
                                    checked={selection.zoneRowIds.includes(r.id)}
                                    onToggle={() =>
                                        patchSelection({
                                            zoneRowIds: toggleId(selection.zoneRowIds, r.id),
                                        })
                                    }
                                />
                            </Box>
                        ))}
                    </Box>
                )}

                <Stack
                    direction="row"
                    spacing={1}
                    sx={{ mt: 2, flexWrap: "wrap", rowGap: 1, alignItems: "center" }}
                >
                    {summary.map((s) => (
                        <Chip
                            key={s.label}
                            size="small"
                            color="info"
                            label={`${s.label}: ${s.n}`}
                        />
                    ))}
                    {summary.length === 0 && (
                        <Typography variant="body2" color="text.secondary">
                            Ничего не выбрано.
                        </Typography>
                    )}
                </Stack>
                <Typography variant="body2" sx={{ mt: 1 }}>
                    Выбрано целей: <b>{count}</b>. Уже добавленные в партию будут пропущены.
                </Typography>
            </DialogContent>
            <DialogActions>
                <Button
                    onClick={() => setSelection(EMPTY_TARGETS_SELECTION)}
                    disabled={count === 0 || busy}
                >
                    Сбросить
                </Button>
                <Box sx={{ flex: 1 }} />
                <Button onClick={onClose} disabled={busy}>
                    Отмена
                </Button>
                <Button
                    onClick={() => void handleSubmit()}
                    variant="contained"
                    disabled={count === 0 || busy || tiersLoading}
                >
                    {busy ? "Добавляем..." : `Добавить (${count})`}
                </Button>
            </DialogActions>
        </Dialog>
    );
}