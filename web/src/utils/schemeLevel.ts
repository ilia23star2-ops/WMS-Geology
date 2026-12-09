/**
 * Уровни большой схемы топологии (topology-locate-levels).
 *
 * Переключатель Стеллаж|Секция|Ярус сужает охват схемы:
 * стеллаж — все секции стойки, секция — ярусы одной секции,
 * ярус — клетки одного яруса. Уровень доступен, если в дереве
 * выбран соответствующий узел; запрошенный уровень прижимается
 * к самому глубокому доступному (нельзя показать ярус, не выбрав его).
 */

/// Уровень большой схемы стеллажной топологии.
export type RackSchemeLevel = "rack" | "section" | "tier";

/// Подписи уровней для переключателя (единые для веб и планшета).
export const RACK_SCHEME_LEVEL_LABELS: Record<RackSchemeLevel, string> = {
    rack: "Стеллаж",
    section: "Секция",
    tier: "Ярус",
};

/// Порядок уровней от мелкого к глубокому.
const LEVEL_ORDER: RackSchemeLevel[] = ["rack", "section", "tier"];

/// Что выбрано в дереве топологии.
export interface RackSelection {
    rackId: number | null;
    sectionId: number | null;
    tierId: number | null;
}

function isAvailable(level: RackSchemeLevel, sel: RackSelection): boolean {
    if (level === "tier") return sel.tierId !== null;
    if (level === "section") return sel.sectionId !== null;
    return sel.rackId !== null;
}

/// Доступные уровни при текущем выборе, от мелкого к глубокому.
export function availableRackLevels(sel: RackSelection): RackSchemeLevel[] {
    return LEVEL_ORDER.filter((lvl) => isAvailable(lvl, sel));
}

/// Уровень по умолчанию — самый глубокий доступный; ничего не выбрано — null.
export function defaultRackLevel(sel: RackSelection): RackSchemeLevel | null {
    const avail = availableRackLevels(sel);
    return avail.length > 0 ? avail[avail.length - 1] : null;
}

/// Запрошенный уровень, прижатый к самому глубокому доступному.
/// Запрос null — уровень по умолчанию; ничего не выбрано — null.
export function clampRackLevel(
    requested: RackSchemeLevel | null,
    sel: RackSelection,
): RackSchemeLevel | null {
    const fallback = defaultRackLevel(sel);
    if (requested === null) return fallback;
    if (fallback === null) return null;
    const requestedIdx = LEVEL_ORDER.indexOf(requested);
    const fallbackIdx = LEVEL_ORDER.indexOf(fallback);
    return LEVEL_ORDER[Math.min(requestedIdx, fallbackIdx)];
}
/// Состояние выбора после клика по названию секции на схеме.
export function sectionPickState(sectionId: number): { sectionId: number; tierId: null; level: RackSchemeLevel } {
    return { sectionId, tierId: null, level: "section" };
}

/// Состояние выбора после клика по метке яруса на схеме.
export function tierPickState(tierId: number, sectionId: number): { sectionId: number; tierId: number; level: RackSchemeLevel } {
    return { sectionId, tierId, level: "tier" };
}

/// Ярус для среза: минимум полей.
export interface TierRef {
    id: number;
    section: number;
    code: string;
}

/// Одноимённые ярусы всех секций стеллажа (срез по ярусу).
export function tierSliceTierIds(tiers: TierRef[], sectionIds: number[], code: string): number[] {
    return tiers.filter((t) => sectionIds.includes(t.section) && t.code === code).map((t) => t.id);
}

/// Одноимённый ярус в целевой секции (пересечение секция × ярус).
export function sameTierInSection(tiers: TierRef[], sectionId: number, code: string): number | null {
    const found = tiers.find((t) => t.section === sectionId && t.code === code);
    return found ? found.id : null;
}
