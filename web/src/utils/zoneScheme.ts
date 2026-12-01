/**
 * Чистая логика схемы зоны (zones-web + zones-stack-ui + zones-stack-interact).
 */
import type { RowOrientation, ZoneSchemePlace } from "../api/zones";

/** Вертикальный ли ряд (стопки сверху вниз). */
export function rowIsVertical(orientation: RowOrientation): boolean {
    return orientation === "vertical";
}

/** Тон квадрата места по счётчику тары. */
export function placeTone(count: number): "empty" | "filled" {
    return count > 0 ? "filled" : "empty";
}

/** Суммарная тара по местам схемы. */
export function schemeTotal(places: ZoneSchemePlace[]): number {
    return places.reduce((acc, p) => acc + p.count, 0);
}

/** Следующий код места в ряду (максимум + 1). */
export function nextPlaceCode(places: ZoneSchemePlace[]): number {
    return places.reduce((max, p) => Math.max(max, p.code), 0) + 1;
}

/** Тара в клетке сетки стопки (номер/Н/З/ТИ из scheme). */
export interface StackContainer {
    container_id: number;
    level: number;
    number?: string | null;
    nz?: string | null;
    research?: string | null;
}

export interface StackCell {
    placeId: number;
    placeCode: number;
    level: number;
    container: StackContainer | null;
    isNext: boolean;
}

export interface StackRowLine {
    level: number;
    count: number;
    cells: StackCell[];
}

export interface StackRowInput {
    places: {
        id: number;
        code: number;
        count: number;
        levels: StackContainer[];
    }[];
}

/**
 * Строки сетки стопки сверху вниз (max(count)+1 … 1).
 * Верхняя строка — «+» вершин стопок; клетка = одна тара.
 */
export function stackGridRows(row: StackRowInput): StackRowLine[] {
    if (row.places.length === 0) return [];
    const maxLevel = row.places.reduce((m, p) => Math.max(m, p.count), 0) + 1;
    const lines: StackRowLine[] = [];
    for (let level = maxLevel; level >= 1; level--) {
        const cells: StackCell[] = row.places.map((p) => {
            const container = p.levels.find((l) => l.level === level) ?? null;
            return {
                placeId: p.id,
                placeCode: p.code,
                level,
                container,
                isNext: level === p.count + 1,
            };
        });
        lines.push({
            level,
            count: cells.filter((c) => c.container !== null).length,
            cells,
        });
    }
    return lines;
}

/** Форма создания тары на полу (значения селектов — строки). */
export interface FloorCreateForm {
    containerTypeId: string;
    siteId: string;
    researchTypeId: string;
    workOrderCoded: string;
    placeId: number;
    level: number;
}

/** Payload одиночного создания: ключи draft_site/draft_research_type (не _id). */
export function buildFloorContainerPayload(f: FloorCreateForm) {
    return {
        container_type: Number(f.containerTypeId),
        floor_place: f.placeId,
        floor_level: f.level,
        draft_site: f.siteId === "" ? null : Number(f.siteId),
        draft_research_type: f.researchTypeId === "" ? null : Number(f.researchTypeId),
        draft_work_order_coded: f.workOrderCoded.trim(),
    };
}
