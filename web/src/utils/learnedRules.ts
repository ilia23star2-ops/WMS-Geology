/**
 * Обучение на подтверждённых правках (rules-learned, заход 3).
 * Пары «буква→цифра» из правок raw→clean копятся в localStorage (глобально),
 * применяются после порога count>=2 (защита от единичной опечатки).
 */
import { apiClient } from "../api/client";

const KEY = "wms-ocr-learned";
const MIN_COUNT = 2;

export interface LearnedPair {
    from: string;
    to: string;
    count: number;
}

export function learnFromEdits(edits: { original: string; clean: string }[]): LearnedPair[] {
    const counts = new Map<string, LearnedPair>();
    for (const e of edits) {
        const a = (e.original ?? "").toUpperCase().replace(/\s+/g, "");
        const b = (e.clean ?? "").toUpperCase().replace(/\s+/g, "");
        if (!a || a.length !== b.length) continue;
        for (let i = 0; i < a.length; i++) {
            const from = a[i];
            const to = b[i];
            if (from === to) continue;
            if (!/[A-Z]/.test(from) || !/[0-9]/.test(to)) continue;
            const k = from + ">" + to;
            const cur = counts.get(k) ?? { from, to, count: 0 };
            cur.count++;
            counts.set(k, cur);
        }
    }
    return Array.from(counts.values());
}

export function loadLearned(): Map<string, string> {
    if (typeof window === "undefined") return new Map();
    try {
        const arr = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
        const m = new Map<string, string>();
        if (Array.isArray(arr)) {
            for (const p of arr) {
                if (p && typeof p.from === "string" && typeof p.to === "string" && (p.count ?? 0) >= MIN_COUNT) {
                    m.set(p.from, p.to);
                }
            }
        }
        return m;
    } catch {
        return new Map();
    }
}

export function mergeLearned(pairs: LearnedPair[]): void {
    if (typeof window === "undefined" || pairs.length === 0) return;
    let arr: LearnedPair[] = [];
    try {
        const cur = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
        if (Array.isArray(cur)) arr = cur;
    } catch {
        arr = [];
    }
    const byKey = new Map(arr.map((p) => [p.from + ">" + p.to, p]));
    for (const p of pairs) {
        const k = p.from + ">" + p.to;
        const cur = byKey.get(k) ?? { from: p.from, to: p.to, count: 0 };
        cur.count += p.count;
        byKey.set(k, cur);
    }
    window.localStorage.setItem(KEY, JSON.stringify(Array.from(byKey.values())));
    invalidateLearned();
}
let cache: Map<string, string> | null = null;
/** Кэш выученного словаря (читаем localStorage один раз). */
export function learnedMap(): Map<string, string> {
    if (!cache) cache = loadLearned();
    return cache;
}
export function invalidateLearned(): void {
    cache = null;
}

/** Читает применённые пары с сервера; при недоступности оставляет локальный кэш. */
export async function syncLearnedFromServer(): Promise<boolean> {
    try {
        const res = await apiClient.get("/ocr/char-rules/");
        const applied = (res.data?.applied ?? []) as { from: string; to: string }[];
        cache = new Map(applied.map((p) => [p.from, p.to]));
        return true;
    } catch {
        return false;
    }
}

/** Отправляет правки на сервер и обновляет кэш применённых пар. */
export async function pushLearnedToServer(edits: { original: string; clean: string }[]): Promise<void> {
    try {
        await apiClient.post("/ocr/char-rules/", { edits });
        await syncLearnedFromServer();
    } catch {
        /* offline: остаёмся на localStorage */
    }
}
