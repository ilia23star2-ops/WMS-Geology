/**
 * Чистые хелперы диалога добавления проб (sample-add-dialog):
 * склейка строки ввода для parseSampleInput и поиск дублей
 * по канону normalizeToken. Без UI.
 */
import { normalizeToken } from "./ocrSampleAudit";

/** Строка ввода для parseSampleInput: база + конец диапазона через дефис. */
export function composeRangeInput(base: string, to: string): string {
    const b = (base ?? "").trim();
    const t = (to ?? "").trim();
    return t ? `${b}-${t}` : b;
}

/** Канонические коды нового диапазона, уже лежащие в списке. */
export function duplicateCodes(codes: string[], existingCanon: Set<string>): string[] {
    const out: string[] = [];
    for (const c of codes) {
        const n = normalizeToken(c);
        if (existingCanon.has(n) && !out.includes(n)) out.push(n);
    }
    return out;
}