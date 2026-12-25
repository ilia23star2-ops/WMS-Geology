/**
 * Локальный персист списка проб OCR (sample-range-expand, вариант В):
 * список и статусы переживают F5 через localStorage по id задачи;
 * серверное поле draft — отдельная пачка ocr-samples-server-persist.
 * Serialize/parse — чистые, I/O остаётся в тонком хуке страницы.
 */
import type { RangeEntry } from "../components/ocr/RangesTable";

export const SAMPLES_STORAGE_PREFIX = "wms.ocr.samples.";

export function storageKey(taskId: number): string {
    return SAMPLES_STORAGE_PREFIX + String(taskId);
}

const REQUIRED = ["id", "rawInput", "prefix", "middle", "allSeqs"] as const;

export function serializeSamples(ranges: RangeEntry[]): string {
    return JSON.stringify(ranges);
}

export function parseSamples(text: string): RangeEntry[] | null {
    try {
        const data: unknown = JSON.parse(text);
        if (!Array.isArray(data)) return null;
        for (const item of data) {
            if (typeof item !== "object" || item === null) return null;
            const rec = item as Record<string, unknown>;
            for (const k of REQUIRED) {
                if (!(k in rec)) return null;
            }
            if (typeof rec.id !== "string" || typeof rec.rawInput !== "string") return null;
            if (
                !Array.isArray(rec.allSeqs) ||
                !Array.isArray(rec.skippedSeqs) ||
                !Array.isArray(rec.selectedSeqs)
            ) {
                return null;
            }
        }
        return data as RangeEntry[];
    } catch {
        return null;
    }
}