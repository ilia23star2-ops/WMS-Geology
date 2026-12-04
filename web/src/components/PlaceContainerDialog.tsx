/**
 * Диалог размещения тар (2f-10a).
 * Позволяет разместить в ячейку (через поддон) или на пол в комнате.
 * Добавлена кнопка вызова Помощника (2.x-sorting).
 */
import { useState } from "react";
import {
    Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle,
    FormControl, FormControlLabel, FormLabel, InputLabel, MenuItem, Radio,
    RadioGroup, Select, Stack, Typography,
} from "@mui/material";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import { useQueryClient } from "@tanstack/react-query";

import {
    apiClient, useCells, useRacks, useRooms, useSections, useTiers, type Cell,
} from "../api";
import SuggestPlacementDialog from "./SuggestPlacementDialog";
import { useZones, useZoneRows, useZoneScheme } from "../api/zones";
import { nextStackLevels } from "../utils/stackLevels";

interface PlaceContainerDialogProps {
    open: boolean;
    containerIds: number[];
    onClose: () => void;
    onSuccess: (message: string) => void;
}

type PlaceMode = "cell" | "floor";

export default function PlaceContainerDialog({
    open, containerIds, onClose, onSuccess,
}: PlaceContainerDialogProps) {
    const queryClient = useQueryClient();
    const [mode, setMode] = useState<PlaceMode>("cell");
    const [suggestOpen, setSuggestOpen] = useState(false);

    const [roomId, setRoomId] = useState<number | "">("");
    const [rackId, setRackId] = useState<number | "">("");
    const [sectionId, setSectionId] = useState<number | "">("");
    const [tierId, setTierId] = useState<number | "">("");
    const [cellId, setCellId] = useState<number | "">("");
    const [floorRoomId, setFloorRoomId] = useState<number | "">("");
    const [floorZoneId, setFloorZoneId] = useState<number | "">("");
    const [floorRowId, setFloorRowId] = useState<number | "">("");
    const [floorPlaceId, setFloorPlaceId] = useState<number | "">("");

    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const rooms = useRooms();
    const racks = useRacks(roomId === "" ? null : roomId);
    const sections = useSections(rackId === "" ? null : rackId);
    const tiers = useTiers(sectionId === "" ? null : sectionId);
    const cells = useCells(tierId === "" ? null : tierId);
    const zones = useZones();
    const zoneRows = useZoneRows();
    const floorScheme = useZoneScheme(floorZoneId === "" ? null : floorZoneId);

    function reset() {
        setMode("cell");
        setRoomId(""); setRackId(""); setSectionId(""); setTierId(""); setCellId("");
        setFloorRoomId(""); setFloorZoneId(""); setFloorRowId(""); setFloorPlaceId("");
        setError(null);
    }

    function handleClose() {
        if (isSubmitting) return;
        reset();
        onClose();
    }

    async function handleSubmit() {
        if (mode === "cell" && cellId === "") {
            setError("Выберите ячейку.");
            return;
        }
        if (mode === "floor" && (floorRoomId === "" || floorPlaceId === "")) {
            setError("Выберите комнату, зону, ряд и стопку.");
            return;
        }

        setIsSubmitting(true);
        setError(null);

        try {
            let message = "Тары успешно размещены.";
            if (mode === "cell") {
                const { data } = await apiClient.post("/storage/containers/bulk-place/", {
                    container_ids: containerIds, cell_id: cellId,
                });
                message = data.message || message;
            } else {
                const place = (floorScheme.data?.rows ?? []).flatMap((r) => r.places).find((pl) => pl.id === floorPlaceId);
                const top = (place?.levels ?? []).reduce((m, l) => Math.max(m, l.level), 0);
                const levels = nextStackLevels(top, containerIds.length);
                for (let i = 0; i < containerIds.length; i++) {
                    await apiClient.patch("/storage/containers/" + containerIds[i] + "/", {
                        pallet: null, floor_room: floorRoomId, floor_place: floorPlaceId,
                        floor_level: levels[i], status: "ACTIVE",
                    });
                }
                message = "Тары размещены в стопку " + (place?.code ?? "") + " (ярусы " + levels.join(", ") + ").";
            }

            queryClient.invalidateQueries({ queryKey: ["containers"] });
            queryClient.invalidateQueries({ queryKey: ["topology"] });
            queryClient.invalidateQueries({ queryKey: ["samples"] });

            onSuccess(message);
            reset();
            onClose();
        } catch (err) {
            const anyErr = err as { response?: { data?: { error?: string } } };
            const msg = anyErr?.response?.data?.error ?? "Не удалось разместить тары.";
            setError(msg);
        } finally {
            setIsSubmitting(false);
        }
    }

    if (!open) return null;

    return (
        <>
            <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pr: 2 }}>
                    <span>Разместить тары</span>
                    <Button
                        variant="outlined"
                        size="small"
                        startIcon={<LightbulbIcon />}
                        onClick={() => setSuggestOpen(true)}
                        color="warning"
                    >
                        Помощник
                    </Button>
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2 }}>
                        Выбрано тар: <b>{containerIds.length}</b>.
                    </Typography>

                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

                    <FormControl component="fieldset" sx={{ mb: 2 }}>
                        <FormLabel component="legend">Куда разместить?</FormLabel>
                        <RadioGroup
                            row
                            value={mode}
                            onChange={(e) => setMode(e.target.value as PlaceMode)}
                        >
                            <FormControlLabel value="cell" control={<Radio />} label="В ячейку (на поддон)" />
                            <FormControlLabel value="floor" control={<Radio />} label="На пол в комнате" />
                        </RadioGroup>
                    </FormControl>

                    {mode === "cell" ? (
                        <Stack spacing={2}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Комната</InputLabel>
                                <Select
                                    label="Комната"
                                    value={roomId}
                                    onChange={(e) => {
                                        setRoomId(e.target.value as number);
                                        setRackId(""); setSectionId(""); setTierId(""); setCellId("");
                                    }}
                                >
                                    {(rooms.data ?? []).map((r) => (
                                        <MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <FormControl fullWidth size="small" disabled={roomId === ""}>
                                <InputLabel>Стеллаж</InputLabel>
                                <Select
                                    label="Стеллаж"
                                    value={rackId}
                                    onChange={(e) => {
                                        setRackId(e.target.value as number);
                                        setSectionId(""); setTierId(""); setCellId("");
                                    }}
                                >
                                    {(racks.data ?? []).map((r) => (
                                        <MenuItem key={r.id} value={r.id}>{r.code}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <FormControl fullWidth size="small" disabled={rackId === ""}>
                                <InputLabel>Секция</InputLabel>
                                <Select
                                    label="Секция"
                                    value={sectionId}
                                    onChange={(e) => {
                                        setSectionId(e.target.value as number);
                                        setTierId(""); setCellId("");
                                    }}
                                >
                                    {(sections.data ?? []).map((s) => (
                                        <MenuItem key={s.id} value={s.id}>{s.code}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <FormControl fullWidth size="small" disabled={sectionId === ""}>
                                <InputLabel>Ярус</InputLabel>
                                <Select
                                    label="Ярус"
                                    value={tierId}
                                    onChange={(e) => {
                                        setTierId(e.target.value as number);
                                        setCellId("");
                                    }}
                                >
                                    {(tiers.data ?? []).map((t) => (
                                        <MenuItem key={t.id} value={t.id}>Ярус {t.code}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>

                            <FormControl fullWidth size="small" disabled={tierId === ""}>
                                <InputLabel>Ячейка</InputLabel>
                                <Select
                                    label="Ячейка"
                                    value={cellId}
                                    onChange={(e) => setCellId(e.target.value as number)}
                                >
                                    {(cells.data ?? []).map((c: Cell) => (
                                        <MenuItem key={c.id} value={c.id}>
                                            {c.full_address} ({c.cell_type === "CORE" ? "Керн" : "Обычная"})
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Stack>
                    ) : (
                        <Stack spacing={2}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Комната</InputLabel>
                                <Select label="Комната" value={floorRoomId} onChange={(e) => { setFloorRoomId(e.target.value as number); setFloorZoneId(""); setFloorRowId(""); setFloorPlaceId(""); }}>
                                    {(rooms.data ?? []).map((r) => (<MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>))}
                                </Select>
                            </FormControl>
                            <FormControl fullWidth size="small" disabled={floorRoomId === ""}>
                                <InputLabel>Зона</InputLabel>
                                <Select label="Зона" value={floorZoneId} onChange={(e) => { setFloorZoneId(e.target.value as number); setFloorRowId(""); setFloorPlaceId(""); }}>
                                    {(zones.data ?? []).filter((z) => z.room === floorRoomId).map((z) => (<MenuItem key={z.id} value={z.id}>{z.code}</MenuItem>))}
                                </Select>
                            </FormControl>
                            <FormControl fullWidth size="small" disabled={floorZoneId === ""}>
                                <InputLabel>Ряд</InputLabel>
                                <Select label="Ряд" value={floorRowId} onChange={(e) => { setFloorRowId(e.target.value as number); setFloorPlaceId(""); }}>
                                    {(zoneRows.data ?? []).filter((r) => r.zone === floorZoneId).map((r) => (<MenuItem key={r.id} value={r.id}>{r.code}</MenuItem>))}
                                </Select>
                            </FormControl>
                            <FormControl fullWidth size="small" disabled={floorRowId === ""}>
                                <InputLabel>Стопка</InputLabel>
                                <Select label="Стопка" value={floorPlaceId} onChange={(e) => setFloorPlaceId(e.target.value as number)}>
                                    {(floorScheme.data?.rows ?? []).filter((r) => r.id === floorRowId).flatMap((r) => r.places).map((pl) => (<MenuItem key={pl.id} value={pl.id}>{`Стопка ${pl.code} (${pl.levels.length} тар)`}</MenuItem>))}
                                </Select>
                            </FormControl>
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose} disabled={isSubmitting}>Отмена</Button>
                    <Button
                        variant="contained"
                        onClick={() => void handleSubmit()}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? "Размещаем..." : "Разместить"}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Вызов Помощника */}
            <SuggestPlacementDialog
                containerIds={suggestOpen ? containerIds : null}
                isMove={false} // В этом диалоге мы размещаем (PENDING), а не перемещаем (ACTIVE)
                onClose={() => setSuggestOpen(false)}
                onSuccess={(msg) => {
                    setSuggestOpen(false);
                    onSuccess(msg);
                    onClose(); // Закрываем и основной диалог, раз тары размещены
                }}
            />
        </>
    );
}