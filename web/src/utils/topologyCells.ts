/**
 * Клиентская фильтрация ячеек по ярусам (topology-cells-batch).
 * Один запрос всех ячеек вместо веера запросов по ярусам.
 */
import type { Cell } from "../api";

/** Ячейки указанных ярусов, порядок сохраняется. */
export function cellsForTierIds(cells: Cell[], tierIds: number[]): Cell[] {
    const set = new Set(tierIds);
    return cells.filter((c) => set.has(c.tier));
}
