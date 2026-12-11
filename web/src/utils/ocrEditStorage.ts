/**
 * Хранение правок слов OCR по задаче (ocr-edit-persist, заход 1).
 * localStorage, ключ по id задачи; безопасный parse (битый JSON → пусто).
 */
const PREFIX = "wms-ocr-edits-";

export function editStorageKey(taskId: number): string {
    return PREFIX + taskId;
}

export function serializeEdits(edits: Map<number, string>): string {
    return JSON.stringify(Array.from(edits.entries()));
}

export function deserializeEdits(raw: string | null): Map<number, string> {
    if (!raw) return new Map();
    try {
        const arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return new Map();
        const m = new Map<number, string>();
        for (const e of arr) {
            if (Array.isArray(e) && typeof e[0] === "number" && typeof e[1] === "string") {
                m.set(e[0], e[1]);
            }
        }
        return m;
    } catch {
        return new Map();
    }
}