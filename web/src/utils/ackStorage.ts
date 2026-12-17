/**
 * Хранение подтверждений правок слов OCR по задаче (ack-persist, заход 1).
 * Подтверждение («подтверждено вручную») живёт в state и терялось при F5:
 * подтверждённая правка снова требовала подтверждения. Теперь acknowledged
 * персистится рядом с картой правок, отдельным ключом; безопасный parse.
 * Чистая логика, без UI — покрывается тестами.
 */
const PREFIX = "wms-ocr-ack-";

export function ackStorageKey(taskId: number): string {
    return PREFIX + taskId;
}

export function serializeAck(ack: Set<number>): string {
    return JSON.stringify(Array.from(ack));
}

export function deserializeAck(raw: string | null): Set<number> {
    if (!raw) return new Set();
    try {
        const arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return new Set();
        return new Set(arr.filter((x): x is number => typeof x === "number"));
    } catch {
        return new Set();
    }
}