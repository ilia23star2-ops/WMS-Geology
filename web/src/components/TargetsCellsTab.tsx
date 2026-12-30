/**
 * print-batch-topology П2в: вкладка «Ячейки» — точечный выбор.
 *
 * Комната приходит из шапки диалога; каскад Стеллаж → Секция → Ярус.
 * Неактивные ячейки видны, но недоступны. Массовые действия —
 * «Все активные» и «Снять ярус» для текущего яруса.
 */
import { useEffect, useState } from "react";
import {
    Box,
    Button,
    Checkbox,
    FormControl,
    FormControlLabel,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    Tooltip,
    Typography,
} from "@mui/material";

import { useCells, useRacks, useSections, useTiers } from "../api";

interface TargetsCellsTabProps {
    roomId: number | "";
    selectedCellIds: number[];
    onCellIdsChange: (ids: number[]) => void;
}

export default function TargetsCellsTab({
    roomId,
    selectedCellIds,
    onCellIdsChange,
}: TargetsCellsTabProps) {
    const [rackId, setRackId] = useState<number | "">("");
    const [sectionId, setSectionId] = useState<number | "">("");
    const [tierId, setTierId] = useState<number | "">("");

    const racks = useRacks(roomId === "" ? null : roomId);
    const sections = useSections(rackId === "" ? null : rackId);
    const tiers = useTiers(sectionId === "" ? null : sectionId);
    const cells = useCells(tierId === "" ? null : tierId);

    // Смена комнаты в шапке сбрасывает локальный каскад.
    useEffect(() => {
        setRackId("");
        setSectionId("");
        setTierId("");
    }, [roomId]);

    const tierCells = cells.data ?? [];
    const activeIds = tierCells.filter((c) => c.is_active).map((c) => c.id);
    const selectedInTier = tierCells.filter((c) =>
        selectedCellIds.includes(c.id),
    ).length;

    function toggleCell(id: number) {
        onCellIdsChange(
            selectedCellIds.includes(id)
                ? selectedCellIds.filter((x) => x !== id)
                : [...selectedCellIds, id],
        );
    }

    function selectAllActive() {
        onCellIdsChange(Array.from(new Set([...selectedCellIds, ...activeIds])));
    }

    function clearTier() {
        const tierIds = new Set(tierCells.map((c) => c.id));
        onCellIdsChange(selectedCellIds.filter((id) => !tierIds.has(id)));
    }

    if (roomId === "") {
        return <Typography>Выберите комнату в шапке диалога.</Typography>;
    }

    return (
        <Box>
            <Stack spacing={1.5} sx={{ mb: 2 }}>
                <FormControl fullWidth size="small">
                    <InputLabel>Стеллаж</InputLabel>
                    <Select
                        label="Стеллаж"
                        value={rackId}
                        onChange={(e) => {
                            setRackId(e.target.value as number);
                            setSectionId("");
                            setTierId("");
                        }}
                        disabled={racks.isLoading}
                    >
                        {(racks.data ?? []).map((r) => (
                            <MenuItem key={r.id} value={r.id}>
                                {r.code}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
                <FormControl fullWidth size="small">
                    <InputLabel>Секция</InputLabel>
                    <Select
                        label="Секция"
                        value={sectionId}
                        onChange={(e) => {
                            setSectionId(e.target.value as number);
                            setTierId("");
                        }}
                        disabled={rackId === "" || sections.isLoading}
                    >
                        {(sections.data ?? []).map((s) => (
                            <MenuItem key={s.id} value={s.id}>
                                {s.code}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
                <FormControl fullWidth size="small">
                    <InputLabel>Ярус</InputLabel>
                    <Select
                        label="Ярус"
                        value={tierId}
                        onChange={(e) => setTierId(e.target.value as number)}
                        disabled={sectionId === "" || tiers.isLoading}
                    >
                        {(tiers.data ?? []).map((t) => (
                            <MenuItem key={t.id} value={t.id}>
                                {t.code}
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>
            </Stack>

            {tierId === "" && <Typography>Выберите ярус.</Typography>}
            {tierId !== "" && cells.isLoading && <Typography>Загрузка…</Typography>}
            {tierId !== "" && !cells.isLoading && tierCells.length === 0 && (
                <Typography>В ярусе нет ячеек.</Typography>
            )}

            {tierCells.map((c) => (
                <Tooltip key={c.id} title={c.full_address} placement="right">
                    <span>
                        <FormControlLabel
                            control={
                                <Checkbox
                                    size="small"
                                    checked={selectedCellIds.includes(c.id)}
                                    onChange={() => toggleCell(c.id)}
                                    disabled={!c.is_active}
                                />
                            }
                            label={
                                c.is_active
                                    ? `Ячейка ${c.code}`
                                    : `Ячейка ${c.code} · неактивна`
                            }
                            sx={{ display: "block" }}
                        />
                    </span>
                </Tooltip>
            ))}

            {tierCells.length > 0 && (
                <Stack direction="row" spacing={1} sx={{ mt: 1, alignItems: "center" }}>
                    <Button
                        size="small"
                        onClick={selectAllActive}
                        disabled={activeIds.length === 0}
                    >
                        Все активные
                    </Button>
                    <Button
                        size="small"
                        onClick={clearTier}
                        disabled={selectedInTier === 0}
                    >
                        Снять ярус
                    </Button>
                    <Typography variant="body2" color="text.secondary">
                        В ярусе выбрано: {selectedInTier} из {tierCells.length}
                    </Typography>
                </Stack>
            )}
        </Box>
    );
}