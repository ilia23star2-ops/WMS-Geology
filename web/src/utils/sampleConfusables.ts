/**
 * Расширенные правила OCR-двойников и выравнивание префикса под участок
 * (rules-learned, заход 1). Чистые функции, без состояния.
 * Двойники применяются ТОЛЬКО к хвосту (цифровая часть), префикс не трогаем.
 */
const TAIL_CONFUSABLES: Record<string, string> = {
    O: "0", Q: "0", D: "0",
    I: "1", L: "1",
    Z: "2",
    E: "3",
    A: "4",
    S: "5",
    G: "6",
    T: "7",
    B: "8",
};

/** Хвост номера: буквы-двойники → цифры. Префикс сюда не передаём. */
export function normalizeSampleTail(tail: string): string {
    return tail.replace(/[OQDILZEASGTB]/g, (ch) => TAIL_CONFUSABLES[ch] ?? ch);
}

function lev(a: string, b: string): number {
    if (a === b) return 0;
    const m = a.length;
    const n = b.length;
    if (!m || !n) return m || n;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
        const cur = [i];
        for (let j = 1; j <= n; j++) {
            cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        }
        prev = cur;
    }
    return prev[n];
}

/**
 * Если голова номера не совпадает ни с одним префиксом участка, но близка
 * (та же длина, <=2 правок) — выравниваем под префикс участка.
 */
export function alignPrefix(number: string, sitePrefixes: string[]): string {
    if (!number || sitePrefixes.length === 0) return number;
    for (const p of sitePrefixes) {
        if (p && number.startsWith(p)) return number;
    }
    const m = number.match(/^[A-Za-z]+/);
    if (!m) return number;
    const head = m[0];
    for (const p of sitePrefixes) {
        if (p && p.length === head.length && lev(head, p) <= 2) {
            return p + number.slice(head.length);
        }
    }
    return number;
}