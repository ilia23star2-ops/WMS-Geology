/**
 * Интерактивная схема стеллажа/секции (topology-scheme).
 * Строки = ярусы (D→A), колонки = ячейки (1..N); цвет = заполненность
 * (серый/зелёный/жёлтый/красный), текущая ячейка в синей рамке.
 * Клик по квадрату = выбрать ячейку (переход к её ярусу/карточке).
 * Группы = секции (для схемы всего стеллажа).
 */
import { Box, Stack, Typography } from "@mui/material";
import type { Cell } from "../../api";
import { occupancyColor, OCCUPANCY_COLORS } from "../../utils/cellOrder";
import type { SchemeRow } from "../../utils/schemeRows";

export interface SchemeGroup {
    label: string;
    rows: SchemeRow[];
    sectionId?: number | null;
}

export default function TopologyScheme({
    groups,
    currentCellId,
    onPickCell,
    currentSectionId = null,
    currentTierId = null,
    onPickSection,
    onPickTier,
}: {
    groups: SchemeGroup[];
    currentCellId: number | null;
    onPickCell: (cell: Cell) => void;
    currentSectionId?: number | null;
    currentTierId?: number | null;
    onPickSection?: (sectionId: number) => void;
    onPickTier?: (tierId: number) => void;
}) {
    return (
        <Box sx={{ overflowX: "auto", pb: 1 }}>
            <Stack direction="row" spacing={3} sx={{ flexWrap: "nowrap", columnGap: 3 }}>
            {groups.map((g, gi) => (
                <Box key={g.label || `group-${gi}`}>
                    {g.label && (
                        <Typography
                            variant="subtitle2"
                            onClick={() => { if (onPickSection && g.sectionId != null) onPickSection(g.sectionId); }}
                            sx={{
                                mb: 0.5,
                                cursor: onPickSection && g.sectionId != null ? "pointer" : "default",
                                color: g.sectionId != null && g.sectionId === currentSectionId ? "primary.main" : undefined,
                                fontWeight: g.sectionId != null && g.sectionId === currentSectionId ? 700 : undefined,
                            }}
                        >
                            {g.label}
                        </Typography>
                    )}
                    <Stack spacing={0.75}>
                        {g.rows.map((row) => (
                            <Stack key={row.tierId} direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                                <Typography
                                    variant="body2"
                                    onClick={() => { if (onPickTier) onPickTier(row.tierId); }}
                                    sx={{
                                        width: 28,
                                        cursor: onPickTier ? "pointer" : "default",
                                        color: row.tierId === currentTierId ? "primary.main" : undefined,
                                        fontWeight: row.tierId === currentTierId ? 700 : undefined,
                                    }}
                                >
                                    {row.label}
                                </Typography>
                                {row.cells.map((c) => (
                                    <Box
                                        key={c.id}
                                        onClick={() => onPickCell(c)}
                                        title={`Ячейка ${c.code}: ${c.containers_count}${c.capacity_limit !== null ? `/${c.capacity_limit}` : ""} тар (клик — открыть)`}
                                        sx={{
                                            width: 26,
                                            height: 26,
                                            borderRadius: 1,
                                            cursor: "pointer",
                                            bgcolor: OCCUPANCY_COLORS[occupancyColor(c.containers_count, c.capacity_limit)],
                                            border: c.id === currentCellId ? "2px solid" : "2px solid transparent",
                                            borderColor: c.id === currentCellId ? "primary.main" : "transparent",
                                            "&:hover": { opacity: 0.85 },
                                        }}
                                    />
                                ))}
                            </Stack>
                        ))}
                    </Stack>
                </Box>
            ))}
            </Stack>
        </Box>
    );
}