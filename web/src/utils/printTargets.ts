/**
 * print-batch-topology: чистые хелперы выбора целей топологии.
 *
 * П2в: секции раскрываются в активные ячейки (sectionCellIds),
 * отдельные ячейки выбираются напрямую (cellIds). Раскрытие —
 * на клиенте при отправке; payload add-targets не меняется.
 * П2г: activeCellIds + sectionPrintPayload для печати из Топологии.
 */
import type { AddTargetsPayload } from "../api/printBatches";

export interface TargetsSelection {
    rackIds: number[];
    sectionIds: number[];
    sectionCellIds: number[];
    cellIds: number[];
    zoneIds: number[];
    zoneRowIds: number[];
}

export const EMPTY_TARGETS_SELECTION: TargetsSelection = {
    rackIds: [],
    sectionIds: [],
    sectionCellIds: [],
    cellIds: [],
    zoneIds: [],
    zoneRowIds: [],
};

/** Добавить/убрать id в списке (для чекбоксов). */
export function toggleId(ids: number[], id: number): number[] {
    return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
}

/** Уникальные id, порядок первого вхождения сохраняется. */
function dedup(ids: number[]): number[] {
    return Array.from(new Set(ids));
}

/** Минимальные формы записей топологии для раскрытия секций. */
export interface TierRef {
    id: number;
    section: number;
}

export interface CellRef {
    id: number;
    tier: number;
    is_active: boolean;
}

/**
 * Секции → id активных ячеек этих секций (через ярусы).
 * Неактивные исключаются, дубли убираются, порядок сохраняется.
 */
export function resolveSectionCells(
    sectionIds: number[],
    tiers: TierRef[],
    cells: CellRef[],
): number[] {
    if (sectionIds.length === 0) return [];
    const wantedSections = new Set(sectionIds);
    const wantedTiers = new Set(
        tiers.filter((t) => wantedSections.has(t.section)).map((t) => t.id),
    );
    return dedup(
        cells
            .filter((c) => c.is_active && wantedTiers.has(c.tier))
            .map((c) => c.id),
    );
}

/** Сколько активных ячеек у секции (для подписей и проверок). */
export function sectionActiveCellCount(
    sectionId: number,
    tiers: TierRef[],
    cells: CellRef[],
): number {
    return resolveSectionCells([sectionId], tiers, cells).length;
}

/** П2г: только активные ячейки списка, дедуп, порядок сохраняется. */
export function activeCellIds(cells: CellRef[]): number[] {
    return dedup(cells.filter((c) => c.is_active).map((c) => c.id));
}

/** П2г: что печатаем у секции (TopologyPrintDialog). */
export type SectionPrintScope = "section" | "all" | "tiers" | "cells";

/**
 * П2г: секция + область печати → payload add-targets.
 * scope "section" — QR самой секции; остальные — уже собранные
 * id активных ячеек (раскрытие делает вызывающий). Пусто → {}.
 */
export function sectionPrintPayload(
    sectionId: number,
    scope: SectionPrintScope,
    cellIds: number[] = [],
): AddTargetsPayload {
    if (scope === "section") return { section_ids: [sectionId] };
    const ids = dedup(cellIds);
    return ids.length > 0 ? { cell_ids: ids } : {};
}

/**
 * Выбор → payload: дедуп, пустые списки не отправляются.
 * expandedCellIds — ячейки, раскрытые из секций при отправке;
 * сливаются с точечно выбранными без дублей.
 */
export function buildTargetsPayload(
    selection: TargetsSelection,
    expandedCellIds: number[] = [],
): AddTargetsPayload {
    const payload: AddTargetsPayload = {};
    const racks = dedup(selection.rackIds);
    const sections = dedup(selection.sectionIds);
    const cells = dedup([...selection.cellIds, ...expandedCellIds]);
    const zones = dedup(selection.zoneIds);
    const rows = dedup(selection.zoneRowIds);
    if (racks.length > 0) payload.rack_ids = racks;
    if (sections.length > 0) payload.section_ids = sections;
    if (cells.length > 0) payload.cell_ids = cells;
    if (zones.length > 0) payload.zone_ids = zones;
    if (rows.length > 0) payload.zone_row_ids = rows;
    return payload;
}

/** Сколько целей выбора (стеллаж/секция считаются за одну единицу). */
export function selectionCount(selection: TargetsSelection): number {
    return (
        dedup(selection.rackIds).length +
        dedup(selection.sectionIds).length +
        dedup(selection.sectionCellIds).length +
        dedup(selection.cellIds).length +
        dedup(selection.zoneIds).length +
        dedup(selection.zoneRowIds).length
    );
}

/** Пустой payload — кнопка «Добавить» задизейблена. */
export function isPayloadEmpty(payload: AddTargetsPayload): boolean {
    return Object.keys(payload).length === 0;
}