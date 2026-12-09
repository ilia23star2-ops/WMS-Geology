/**
 * Сетка стопки ряда зоны (zones-stack-ui + zones-stack-interact).
 * Стопки (места) — колонки, ярусы — строки снизу вверх.
 * Клетка = одна тара: подпись Н/З · ТИ · номер; «+» на вершине стопки.
 * Клик «+» → onPlaceAt(placeId, level); клик занятой → onOpenContainer(id).
 */
import { Box, Stack, Typography } from "@mui/material";

import { stackGridRows } from "../../utils/zoneScheme";
import type { StackRowInput } from "../../utils/zoneScheme";

const CELL_W = 132;

export default function RowStackGrid({
    row,
    onPlaceAt,
    onOpenContainer,
    onAddPlace,
    onOpenPlace,
    onPickPlace,
    currentPlaceId = null,
}: {
    row: StackRowInput;
    onPlaceAt?: (placeId: number, level: number, placeCode: number) => void;
    onOpenContainer?: (containerId: number) => void;
    onAddPlace?: () => void;
    onOpenPlace?: (placeId: number) => void;
    onPickPlace?: (placeId: number) => void;
    currentPlaceId?: number | null;
}) {
    const lines = stackGridRows(row);
    if (lines.length === 0) {
        return <Typography color="text.secondary">В ряду пока нет мест.</Typography>;
    }
    return (
        <Stack spacing={0.75}>
            {lines.map((line) => (
                <Stack
                    key={line.level}
                    direction="row"
                    spacing={0.75}
                    sx={{ alignItems: "center" }}
                >
                    <Box sx={{ width: 64, fontSize: 12, color: "text.secondary" }}>
                        {`Ярус ${line.level} · ${line.count}`}
                    </Box>
                    {line.cells.map((cell) => {
                        const clickable =
                            (cell.container !== null && onOpenContainer !== undefined)
                            || (cell.isNext && onPlaceAt !== undefined);
                        return (
                            <Box
                                key={cell.placeId}
                                onClick={
                                    cell.container !== null && onOpenContainer
                                        ? () => onOpenContainer(cell.container!.container_id)
                                        : cell.isNext && onPlaceAt
                                            ? () => onPlaceAt(cell.placeId, cell.level, cell.placeCode)
                                            : undefined
                                }
                                title={
                                    cell.container
                                        ? `Стопка ${cell.placeCode}, ярус ${cell.level}: открыть тару`
                                        : cell.isNext
                                            ? `Стопка ${cell.placeCode}, ярус ${cell.level}: поставить тару`
                                            : `Стопка ${cell.placeCode}: пусто`
                                }
                                sx={{
                                    width: CELL_W,
                                    height: 34,
                                    borderRadius: 1,
                                    bgcolor: cell.container
                                        ? "#2EB84C"
                                        : cell.isNext ? "#E3F2FD" : "#BDBDBD",
                                    color: cell.container ? "#fff" : "text.secondary",
                                    fontSize: 11,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    px: 0.5,
                                    overflow: "hidden",
                                    whiteSpace: "nowrap",
                                    cursor: clickable ? "pointer" : "default",
                                }}
                            >
                                {cell.container
                                    ? `${cell.container.nz || "Без Н/З"} · ${cell.container.research || "Без ТИ"} · ${cell.container.number ?? ""}`
                                    : cell.isNext ? "+" : ""}
                            </Box>
                        );
                    })}
                    <Box
                        onClick={line.level === 1 && onAddPlace ? onAddPlace : undefined}
                        title="Добавить стопку"
                        sx={{
                            width: CELL_W,
                            height: 34,
                            borderRadius: 1,
                            bgcolor: line.level === 1 && onAddPlace ? "#E3F2FD" : "transparent",
                            color: "text.secondary",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: line.level === 1 && onAddPlace ? "pointer" : "default",
                        }}
                    >
                        {line.level === 1 && onAddPlace ? "+" : ""}
                    </Box>
                </Stack>
            ))}
            <Stack direction="row" spacing={0.75}>
                <Box sx={{ width: 64 }} />
                {row.places.map((p) => (
                    <Box
                        key={p.id}
                        onClick={() => { if (onPickPlace) onPickPlace(p.id); if (onOpenPlace) onOpenPlace(p.id); }}
                        title={onOpenPlace ? "Открыть карточку стопки" : undefined}
                        sx={{
                            width: CELL_W,
                            fontSize: 11,
                            color: p.id === currentPlaceId ? "primary.main" : "text.secondary",
                            fontWeight: p.id === currentPlaceId ? 700 : undefined,
                            textAlign: "center",
                            cursor: onOpenPlace || onPickPlace ? "pointer" : "default",
                            textDecoration: onOpenPlace ? "underline" : "none",
                        }}
                    >
                        {`Стопка ${p.code}`}
                    </Box>
                ))}
                <Box sx={{ width: CELL_W, fontSize: 11, color: "text.secondary", textAlign: "center" }}>{
                    onAddPlace ? "+ стопка" : ""
                }</Box>
            </Stack>
        </Stack>
    );
}