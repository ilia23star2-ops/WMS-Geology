/**
 * Счётчики заголовка панели правок слов (panel-collapse, заход 1).
 * Панель свёрнута по умолчанию и показывает одной строкой: всего правок,
 * сколько из них авто-фиксы канонизатора и сколько ручных.
 * Подтверждения убраны (решение 1.141) — счётчика «не подтверждено» нет.
 * Чистая логика, без UI — покрывается тестами.
 */
import type { WordEdit } from "./ocrTokenEdits";
import { needsConfirmation, type EditVerdict } from "./ocrEditVerdict";

export interface EditPanelCounts {
    total: number;
    auto: number;
    manual: number;
}

export function editPanelCounts(
    edits: WordEdit[],
    verdicts: Map<number, EditVerdict>,
): EditPanelCounts {
    let auto = 0;
    let manual = 0;
    for (const e of edits) {
        const v = verdicts.get(e.index);
        if (v && needsConfirmation(v)) {
            manual += 1;
        } else {
            auto += 1;
        }
    }
    return { total: edits.length, auto, manual };
}