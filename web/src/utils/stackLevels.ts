/**
 * Авто-уровни стопки при размещении (place-card-web).
 * Несколько тар ставятся лесенкой поверх существующих.
 */
export function nextStackLevels(existingTop: number, count: number): number[] {
    const top = Number.isFinite(existingTop) && existingTop > 0 ? Math.floor(existingTop) : 0;
    const n = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
    return Array.from({ length: n }, (_, i) => top + i + 1);
}
