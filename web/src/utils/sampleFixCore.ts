/**
 * Ядро исправления проб (ocr-sample-fixloop, заход 1).
 *
 * Надстройка над ocrSampleAudit.normalizeToken и parseSampleInput:
 *  - гомоглифы кириллицы в префиксе → латиница, но ТОЛЬКО если результат
 *    начинается с префикса из справочников (без слепого транслита);
 *  - правило исправления из diff «сырой → исправленный» (посимвольные замены);
 *  - применение накопленных правил к токену;
 *  - группировка неразобранных проб по типу проблемы (для панели «Проблемы»).
 * Чистая логика, без UI — покрывается тестами.
 */
import { normalizeToken } from "./ocrSampleAudit";
import { parseSampleInput } from "./parseSampleInput";

/** Кириллические двойники латиницы в префиксе (наблюдены на фото 81). */
const HOMOGLYPH: Record<string, string> = {
    А: "A",
    Б: "B",
    В: "V",
    Е: "E",
    К: "K",
    М: "M",
    Н: "H",
    О: "O",
    Р: "P",
    С: "C",
    Т: "T",
    У: "Y",
    Х: "X",
    Э: "S",
};

export interface CanonicalResult {
    token: string;
    changed: boolean;
}

/** Префикс-гомоглифы → латиница, если результат совпал со справочником. */
export function canonicalSampleToken(
    raw: string,
    validPrefixes: string[],
): CanonicalResult {
    const base = normalizeToken(raw, validPrefixes);
    const headMatch = base.match(/^[A-ZА-ЯЁ]+/);
    if (!headMatch) return { token: base, changed: false };
    const head = headMatch[0];
    const mappedHead = head
        .split("")
        .map((ch) => HOMOGLYPH[ch] ?? ch)
        .join("");
    if (mappedHead === head) return { token: base, changed: false };
    const candidate = mappedHead + base.slice(head.length);
    const ok = validPrefixes.some(
        (p) => p.length >= 2 && candidate.startsWith(p.toUpperCase()),
    );
    if (!ok) return { token: base, changed: false };
    return { token: candidate, changed: true };
}

export interface FixRule {
    from: string;
    to: string;
}

/** Правило из diff: только посимвольные замены одинаковой длины. */
export function diffToRule(raw: string, fixed: string): FixRule[] {
    const a = (raw ?? "").toUpperCase();
    const b = (fixed ?? "").toUpperCase();
    if (a.length !== b.length) return [];
    const out: FixRule[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < a.length; i++) {
        if (a[i] === b[i]) continue;
        const key = a[i] + ">" + b[i];
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ from: a[i], to: b[i] });
    }
    return out;
}

/** Применить накопленные правила к токену (глобальная замена символов). */
export function applyRules(token: string, rules: FixRule[]): string {
    let s = (token ?? "").toUpperCase();
    for (const r of rules) {
        if (!r.from) continue;
        s = s.split(r.from).join(r.to);
    }
    return s;
}

export type IssueGroup =
    | "prefix-cyrillic"
    | "unknown-prefix"
    | "tail-confusion"
    | "spaces-hyphens"
    | "other";

export interface IssueBucket {
    group: IssueGroup;
    tokens: string[];
}

export interface ParseOptions {
    laboratoryPrefixes: string[];
    siteMatchPatterns: string[];
    hasIncomingWorkOrder: boolean;
}

/** Неразобранные пробы → группы по типу проблемы (порядок = приоритет). */
export function groupIssues(
    tokens: string[],
    opts: ParseOptions,
): IssueBucket[] {
    const prefixes = [...opts.laboratoryPrefixes, ...opts.siteMatchPatterns];
    const buckets = new Map<IssueGroup, string[]>();
    const add = (g: IssueGroup, t: string) => {
        const arr = buckets.get(g) ?? [];
        arr.push(t);
        buckets.set(g, arr);
    };
    for (const raw of tokens) {
        // Проблема = сырой (нормализованный) токен не разбирается.
        // Канонизация здесь только предлагает правку, но не скрывает проблему.
        const base = normalizeToken(raw, prefixes);
        if (parseSampleInput(base, opts).ok) continue;
        const upper = (raw ?? "").toUpperCase();
        const head = (upper.match(/^[A-ZА-ЯЁ]+/) ?? [""])[0];
        const headKnown = prefixes.some(
            (p) => p.length >= 2 && upper.startsWith(p.toUpperCase()),
        );
        if (/[А-ЯЁ]/.test(head)) add("prefix-cyrillic", raw);
        else if (!headKnown) add("unknown-prefix", raw);
        else if (/[OILБЭ]/.test(upper.slice(head.length))) add("tail-confusion", raw);
        else if (/[\s-]/.test(upper)) add("spaces-hyphens", raw);
        else add("other", raw);
    }
    const order: IssueGroup[] = [
        "prefix-cyrillic",
        "unknown-prefix",
        "tail-confusion",
        "spaces-hyphens",
        "other",
    ];
    return order
        .filter((g) => buckets.has(g))
        .map((g) => ({ group: g, tokens: buckets.get(g) ?? [] }));
}