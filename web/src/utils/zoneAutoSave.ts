/**
 * Ворота авто-сохранения разметки зон (zones-clear-hang, решение 1.151).
 * Пустой набор уходит на сервер только после явной очистки оператором:
 * при загрузке задачи пустая разметка сервер не стирает.
 */
export interface AutoSaveGate {
    taskId: number;
    wordCount: number;
    zoneCount: number;
    cleared: boolean;
    catalogsReady: boolean;
    prefixCount: number;
}

/** Можно ли запускать авто-сохранение разметки. */
export function shouldAutoSaveZones(g: AutoSaveGate): boolean {
    if (g.taskId === 0) return false;
    if (g.wordCount === 0) return false;
    if (!g.catalogsReady) return false;
    if (g.prefixCount === 0) return false;
    if (g.zoneCount === 0) return g.cleared;
    return true;
}