/**
 * Локальный персист списка проб OCR (sample-range-preview-persist, вариант В):
 * список переживает F5 через localStorage по id задачи. Ядро loadStep/writeStep
 * чистое и под тестами (§17: запись молчит до гидрации, StrictMode не затирает).
 * Серверное поле draft — отдельная пачка ocr-samples-server-persist.
 */
import { useEffect, useState } from "react";

import type { RangeEntry } from "../components/ocr/RangesTable";
import { loadStep, writeStep, type PersistState } from "../utils/sampleRowsStorage";

export function useSampleRowsPersist(
    taskId: number | null,
    ranges: RangeEntry[],
    setRanges: (rows: RangeEntry[]) => void,
): { hadStored: boolean } {
    const [state, setState] = useState<PersistState>({ hydratedKey: null });
    const [hadStored, setHadStored] = useState(false);

    useEffect(() => {
        const step = loadStep(taskId, (key) => window.localStorage.getItem(key));
        if (step.ranges) setRanges(step.ranges);
        setHadStored(step.ranges !== null);
        setState(step.state);
    }, [taskId, setRanges]);

    useEffect(() => {
        const write = writeStep(state, ranges);
        if (!write) return;
        try {
            window.localStorage.setItem(write.key, write.text);
        } catch {
            /* localStorage недоступен — живём без персиста */
        }
    }, [state, ranges]);

    return { hadStored };
}