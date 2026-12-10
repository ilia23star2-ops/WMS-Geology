/**
 * Реестр корневых причин проблем проб (classifier-registry, заход 1).
 *
 * Один проблемный токен = одна причина (первое сработавшее правило).
 * Порядок = приоритет: склейка строк → кириллица в префиксе → двойники
 * хвоста → разделители/пробелы → низкая уверенность → прочее.
 * Новый класс добавляется одним объектом в PROBLEM_RULES + тестом.
 * Чистая логика, без UI — покрывается тестами.
 */
export interface ProblemToken {
    raw: string;
    number: string;
    height: number;
    confidence: number;
}

export interface ProblemCtx {
    prefixes: string[];
    pitch: number;
}

export interface ProblemRule {
    id: string;
    title: string;
    color: string;
    detect: (t: ProblemToken, ctx: ProblemCtx) => boolean;
}

const head = (s: string) => (s.toUpperCase().match(/^[A-ZА-ЯЁ]+/) ?? [""])[0];
const knownPrefix = (s: string, prefixes: string[]) => {
    const u = s.toUpperCase();
    let best = "";
    for (const p of prefixes) {
        const P = p.toUpperCase();
        if (P.length >= 2 && u.startsWith(P) && P.length > best.length) best = P;
    }
    return best;
};
const tail = (s: string, prefixes: string[]) => {
    const u = s.toUpperCase();
    const kp = knownPrefix(u, prefixes);
    if (kp) return u.slice(kp.length);
    return u.slice(head(s).length);
};

export const PROBLEM_RULES: ProblemRule[] = [
    {
        id: "merged-rows",
        title: "Склейка строк (один bbox на две пробы)",
        color: "#D81B60",
        detect: (t, ctx) => ctx.pitch > 0 && t.height > ctx.pitch * 1.6,
    },
    {
        id: "prefix-homoglyph",
        title: "Кириллица в префиксе",
        color: "#8E24AA",
        detect: (t) => /[А-ЯЁ]/.test(head(t.raw)),
    },
    {
        id: "tail-confusable",
        title: "Буква-двойник вместо цифры",
        color: "#EF6C00",
        detect: (t, ctx) => /[OILБЭЗ]/.test(tail(t.raw, ctx.prefixes)),
    },
    {
        id: "separators",
        title: "Лишние пробелы/дефисы",
        color: "#5D4037",
        detect: (t) => /[\s-]/.test(t.raw),
    },
    {
        id: "low-confidence",
        title: "Низкая уверенность OCR",
        color: "#546E7A",
        detect: (t) => t.confidence < 0.3,
    },
    {
        id: "other",
        title: "Прочее",
        color: "#455A64",
        detect: () => true,
    },
];

/** Первая (самая приоритетная) сработавшая причина. */
export function classifyProblem(t: ProblemToken, ctx: ProblemCtx): ProblemRule {
    return PROBLEM_RULES.find((r) => r.detect(t, ctx)) ?? PROBLEM_RULES[PROBLEM_RULES.length - 1];
}