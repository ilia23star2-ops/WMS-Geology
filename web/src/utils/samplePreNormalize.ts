/**
 * Пред-подготовка сырых OCR-токенов перед анализатором (per-row, заход 2).
 *
 * Lossless: оригинал сохраняется в raw (для ghost-diff, обучения и отката),
 * нормализуется копия clean. Безопасные правила: NFKC/fullWidth, юникод-тире,
 * невидимые пробелы, trim, снятие обрамляющего мусора, хвостовая пунктуация,
 * удаление пробелов внутри, upper, кириллица→латиница в префиксе только по
 * справочнику, двойники цифр в хвосте. Дефис между цифрами и пропущенные
 * цифры НЕ трогаем — это зона классификатора.
 * Чистая логика, без UI — покрывается тестами.
 */
import { canonicalSampleToken } from "./sampleFixCore";

export interface PreNormalizeResult {
    clean: string;
    raw: string;
    changes: string[];
}

const HEAD_RE = /^[A-ZА-ЯЁ]+/;

function knownPrefix(s: string, prefixes: string[]): string {
    const u = s.toUpperCase();
    let best = "";
    for (const p of prefixes) {
        const P = p.toUpperCase();
        if (P.length >= 2 && u.startsWith(P) && P.length > best.length) best = P;
    }
    return best;
}

function splitTail(s: string, prefixes: string[]): [string, string] {
    const kp = knownPrefix(s, prefixes);
    if (kp) return [kp, s.slice(kp.length)];
    const m = s.match(HEAD_RE);
    const h = m ? m[0] : "";
    return [h, s.slice(h.length)];
}

export function preNormalize(raw: string, prefixes: string[] = []): PreNormalizeResult {
    const orig = raw ?? "";
    const changes: string[] = [];
    let s = orig;

    const nfkc = s.normalize("NFKC");
    if (nfkc !== s) changes.push("nfkc");
    s = nfkc;

    const dash = s.replace(/[\u2010-\u2015\u2212]/g, "-");
    if (dash !== s) changes.push("unicode-dash");
    s = dash;

    const invis = s.replace(/[\u00A0\u200B-\u200D\uFEFF]/g, " ");
    if (invis !== s) changes.push("invisible-space");
    s = invis;

    const trimmed = s.trim();
    if (trimmed !== s) changes.push("trim");
    s = trimmed;

    const unbr = s.replace(/^[\[\]"'`№#]+/, "").replace(/[\[\]"'`]+$/, "");
    if (unbr !== s) changes.push("strip-brackets");
    s = unbr;

    const unpunct = s.replace(/[.,;:]+$/, "");
    if (unpunct !== s) changes.push("strip-trailing-punct");
    s = unpunct;

    const nospace = s.replace(/\s+/g, "");
    if (nospace !== s) changes.push("remove-spaces");
    s = nospace;

    const upper = s.toUpperCase();
    if (upper !== s) changes.push("upper");
    s = upper;

    const canon = canonicalSampleToken(s, prefixes);
    if (canon.changed) {
        changes.push("prefix-homoglyph");
        s = canon.token;
    }

    const [head, tail] = splitTail(s, prefixes);
    const fixedTail = tail
        .replace(/[OО]/g, "0")
        .replace(/[IІL]/g, "1")
        .replace(/З/g, "3")
        .replace(/Б/g, "6");
    if (fixedTail !== tail) {
        changes.push("tail-confusable");
        s = head + fixedTail;
    }

    return { clean: s, raw: orig, changes };
}