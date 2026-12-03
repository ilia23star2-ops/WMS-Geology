import { describe, expect, it } from "vitest";
import { cellsForTierIds } from "./topologyCells";
import type { Cell } from "../api";

const cell = (id: number, tier: number): Cell => ({
    id,
    tier,
    code: String(id),
    full_address: "",
    cell_type: "STANDARD",
    qr_code: null,
    is_active: true,
    pallet_id: null,
    pallet_status: null,
    containers_count: 0,
    capacity_limit: null,
});

describe("cellsForTierIds", () => {
    it("фильтрует по ярусам и сохраняет порядок", () => {
        const cells = [cell(1, 10), cell(2, 20), cell(3, 10), cell(4, 30)];
        expect(cellsForTierIds(cells, [10, 30]).map((c) => c.id)).toEqual([1, 3, 4]);
    });
    it("пустой список ярусов — пусто", () => {
        expect(cellsForTierIds([cell(1, 10)], [])).toEqual([]);
    });
    it("нет совпадений — пусто", () => {
        expect(cellsForTierIds([cell(1, 10)], [99])).toEqual([]);
    });
});
