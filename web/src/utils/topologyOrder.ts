/**
 * Числовой порядок узлов топологии (web-topology-order).
 * Коды-числа сортируются как числа (1, 2, … 10), остальные — по алфавиту.
 */
export function sortCatalog<T extends { code: string }>(list: T[]): T[] {
    return [...list].sort((a, b) => {
        const na = Number.parseInt(a.code, 10);
        const nb = Number.parseInt(b.code, 10);
        const aNum = Number.isFinite(na) && String(na) === a.code.trim();
        const bNum = Number.isFinite(nb) && String(nb) === b.code.trim();
        if (aNum && bNum) return na - nb;
        return a.code.localeCompare(b.code, "ru");
    });
}

/** Ярусы: снизу вверх по коду A–D (код = позиция); уровень — только тай-брейк. */
export function sortTiers<T extends { code: string; level_number?: number | null }>(list: T[]): T[] {
    return [...list].sort(
        (a, b) => a.code.localeCompare(b.code, "ru") || (a.level_number ?? 0) - (b.level_number ?? 0),
    );
}
