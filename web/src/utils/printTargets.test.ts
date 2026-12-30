/**
 * print-batch-topology П2а/П2в/П2г: хелперы выбора целей топологии.
 */
import { describe, expect, it } from "vitest";

import {
    EMPTY_TARGETS_SELECTION,
    activeCellIds,
    buildTargetsPayload,
    isPayloadEmpty,
    resolveSectionCells,
    sectionActiveCellCount,
    sectionPrintPayload,
    selectionCount,
    toggleId,
} from "./printTargets";

const TIERS = [
    { id: 10, section: 1 },
    { id: 11, section: 1 },
    { id: 12, section: 2 },
];

const CELLS = [
    { id: 100, tier: 10, is_active: true },
    { id: 101, tier: 11, is_active: false },
    { id: 102, tier: 12, is_active: true },
    { id: 103, tier: 10, is_active: true },
];

describe("toggleId", () => {
    it("добавляет id, если его нет", () => {
        expect(toggleId([1, 2], 3)).toEqual([1, 2, 3]);
    });

    it("убирает id, если он есть", () => {
        expect(toggleId([1, 2, 3], 2)).toEqual([1, 3]);
    });
});

describe("buildTargetsPayload", () => {
    it("пустой выбор → пустой payload", () => {
        expect(buildTargetsPayload(EMPTY_TARGETS_SELECTION)).toEqual({});
    });

    it("дедуплицирует id внутри списков", () => {
        const payload = buildTargetsPayload({
            ...EMPTY_TARGETS_SELECTION,
            rackIds: [5, 5, 2],
        });
        expect(payload.rack_ids).toEqual([5, 2]);
    });

    it("не включает пустые списки", () => {
        const payload = buildTargetsPayload({
            ...EMPTY_TARGETS_SELECTION,
            sectionIds: [7],
        });
        expect(payload).toEqual({ section_ids: [7] });
        expect(payload.rack_ids).toBeUndefined();
    });

    it("все виды целей попадают в payload, sectionCellIds — отдельного ключа не имеет", () => {
        const payload = buildTargetsPayload(
            {
                rackIds: [1],
                sectionIds: [2],
                sectionCellIds: [3],
                cellIds: [4],
                zoneIds: [5],
                zoneRowIds: [6],
            },
            [7],
        );
        expect(payload).toEqual({
            rack_ids: [1],
            section_ids: [2],
            cell_ids: [4, 7],
            zone_ids: [5],
            zone_row_ids: [6],
        });
    });

    it("раскрытые ячейки сливаются с точечными без дублей", () => {
        const payload = buildTargetsPayload(
            { ...EMPTY_TARGETS_SELECTION, cellIds: [4, 7] },
            [7, 8],
        );
        expect(payload.cell_ids).toEqual([4, 7, 8]);
    });

    it("только раскрытие секций даёт cell_ids", () => {
        const payload = buildTargetsPayload(
            { ...EMPTY_TARGETS_SELECTION, sectionCellIds: [1] },
            [100, 103],
        );
        expect(payload).toEqual({ cell_ids: [100, 103] });
    });
});

describe("selectionCount / isPayloadEmpty", () => {
    it("считает уникальные цели по всем шести спискам", () => {
        expect(
            selectionCount({
                rackIds: [1, 1],
                sectionIds: [2],
                sectionCellIds: [3, 3],
                cellIds: [4],
                zoneIds: [],
                zoneRowIds: [5, 6],
            }),
        ).toBe(6);
    });

    it("isPayloadEmpty различает пустой и непустой", () => {
        expect(isPayloadEmpty({})).toBe(true);
        expect(isPayloadEmpty({ zone_ids: [1] })).toBe(false);
    });
});

describe("resolveSectionCells", () => {
    it("раскрывает секцию в активные ячейки через ярусы", () => {
        expect(resolveSectionCells([1], TIERS, CELLS)).toEqual([100, 103]);
    });

    it("неактивные ячейки исключаются", () => {
        const ids = resolveSectionCells([1, 2], TIERS, CELLS);
        expect(ids).not.toContain(101);
        expect(ids).toContain(102);
    });

    it("дубли ячеек убираются", () => {
        const doubled = [...CELLS, { id: 100, tier: 10, is_active: true }];
        expect(resolveSectionCells([1], TIERS, doubled)).toEqual([100, 103]);
    });

    it("пустой список секций и неизвестная секция дают пустой результат", () => {
        expect(resolveSectionCells([], TIERS, CELLS)).toEqual([]);
        expect(resolveSectionCells([999], TIERS, CELLS)).toEqual([]);
    });
});

describe("sectionActiveCellCount", () => {
    it("считает активные ячейки секции", () => {
        expect(sectionActiveCellCount(1, TIERS, CELLS)).toBe(2);
        expect(sectionActiveCellCount(2, TIERS, CELLS)).toBe(1);
    });
});

describe("activeCellIds (П2г)", () => {
    it("оставляет только активные ячейки", () => {
        expect(activeCellIds(CELLS)).toEqual([100, 102, 103]);
    });

    it("убирает дубли, порядок сохраняется", () => {
        const doubled = [...CELLS, { id: 100, tier: 10, is_active: true }];
        expect(activeCellIds(doubled)).toEqual([100, 102, 103]);
    });
});

describe("sectionPrintPayload (П2г)", () => {
    it("scope section → QR самой секции", () => {
        expect(sectionPrintPayload(5, "section")).toEqual({ section_ids: [5] });
    });

    it("scope all → собранные ячейки", () => {
        expect(sectionPrintPayload(5, "all", [1, 2])).toEqual({ cell_ids: [1, 2] });
    });

    it("scope tiers дедуплицирует ячейки", () => {
        expect(sectionPrintPayload(5, "tiers", [1, 1, 2])).toEqual({ cell_ids: [1, 2] });
    });

    it("пустые ячейки → пустой payload (кнопка гаснет)", () => {
        expect(sectionPrintPayload(5, "cells", [])).toEqual({});
        expect(sectionPrintPayload(5, "all")).toEqual({});
    });
});