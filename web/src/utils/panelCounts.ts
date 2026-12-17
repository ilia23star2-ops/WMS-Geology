/**
 * Счётчики заголовка панели правок слов (panel-collapse, заход 1).
 * Панель свёрнута по умолчанию и показывает одной строкой: всего правок,
 * сколько из них авто-фиксы канонизатора, сколько ручных и сколько ручных
 * ещё не подтверждены. Чистая логика, без UI — покрывается тестами.
 */
import type { WordEdit } from "./ocrTokenEdits";
import { needsConfirmation, type EditVerdict } from "./ocrEditVerdict";

export interface EditPanelCounts {
    total: number;
    auto: number;
    manual: number;
    pending: number;
}

export function editPanelCounts(
    edits: WordEdit[],
    verdicts: Map<number, EditVerdict>,
    acknowledged: Set<number>,
): EditPanelCounts {
    let auto = 0;
    let manual = 0;
    let pending = 0;
    for (const e of edits) {
        const v = verdicts.get(e.index);
        if (v && needsConfirmation(v)) {
            manual += 1;
            if (!acknowledged.has(e.index)) pending += 1;
        } else {
            auto += 1;
        }
    }
    return { total: edits.length, auto, manual, pending };
}