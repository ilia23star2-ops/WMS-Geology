/**
 * Расширенные правила OCR-двойников и выравнивание префикса под участок
 * (rules-learned, заход 1; prefix-align, 2026-12-21). Чистые функции, без состояния.
 * Двойники применяются к хвосту и к границе сразу после префикса; сам префикс не сворачиваем.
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

/** Остаток похож на номер: начинается с цифры или двойника и содержит не меньше трёх цифр. */
function looksLikeNumberTail(rest: string): boolean {
    if (!/^[0-9OQDILZEASGTB]/.test(rest)) return false;
    return (rest.match(/[0-9]/g) ?? []).length >= 3;
}

/**
 * Выравниваем голову номера под известный префикс участка.
 * Голову берём СРЕЗОМ по длине префикса, а не жадным регекспом: спутанный O сразу
 * после префикса иначе попадает в голову (PRSO против PNS) и блокирует выравнивание
 * навсегда. Кандидат должен быть единственным на лучшей дистанции — иначе разные
 * реальные префиксы схлопнутся. После выравнивания сворачиваем двойника на границе,
 * если за ним цифра: PNSO6501077 → PNS06501077.
 */
export function alignPrefix(number: string, sitePrefixes: string[]): string {
    if (!number || sitePrefixes.length === 0) return number;
    for (const p of sitePrefixes) {
        if (p && number.startsWith(p)) return number;
    }
    let best: string | null = null;
    let bestDist = 3;
    let ties = 0;
    for (const p of sitePrefixes) {
        if (!p || p.length < 2 || number.length <= p.length + 2) continue;
        const head = number.slice(0, p.length);
        if (!/^[A-Za-z]+$/.test(head)) continue;
        const rest = number.slice(p.length);
        if (!looksLikeNumberTail(rest)) continue;
        const d = lev(head, p);
        if (d > 2) continue;
        if (d < bestDist) {
            bestDist = d;
            best = p;
            ties = 1;
        } else if (d === bestDist) {
            ties += 1;
        }
    }
    if (best === null || ties !== 1) return number;
    let rest = number.slice(best.length);
    const folded = TAIL_CONFUSABLES[rest[0]];
    if (folded && /[0-9]/.test(rest[1] ?? "")) rest = folded + rest.slice(1);
    return best + rest;
}