/**
 * Авто-определение зон по словам OCR (6e-2-web-5-c, справочники 5-d, fix).
 * Метки этикетки приоритетнее; недостающее добирается контекстом:
 * значение из справочника (ICP — тип исследования, имя участка в строке)
 * или формат (Н/З, номер тары числом либо сокращением «Ящ.1»).
 * Каждое слово занимает одна зона — иначе дубли зон сдвигали разметку
 * каскадом и зона уезжала со своего текста.
 * Чистая логика, без UI — покрыта тестами.
 */
import type { OcrWord, OcrZone, OcrZoneType } from "../api/ocr";
import { looksLikeSample, parseContainerLabel, normalizeWorkOrder } from "./zoneExtract";
import {
    bboxToRect,
    clampRect,
    rectToBbox,
    type Rect,
    type Size,
} from "./zoneDraw";

export interface DetectContext {
    researchTypes?: { code: string; name: string }[];
    containerTypes?: string[];
    sites?: { code: string; name: string; match_patterns?: string[] }[];
    workOrders?: string[];
}

export interface AutoDetectResult {
    zones: OcrZone[];
    found: OcrZoneType[];
    missing: OcrZoneType[];
    sampleCount: number;
}

const WANTED: OcrZoneType[] = [
    "site",
    "work_order_coded",
    "container_number",
    "research_type",
    "sample",
];

const MIN_CONFIDENCE = 0.2;
const PAD = 4;

interface Item {
    id: number;
    text: string;
    norm: string;
    rect: Rect;
    cx: number;
    cy: number;
}

function normText(t: string): string {
    return (t ?? "").toUpperCase().replace(/\s+/g, "").replace(/[:.]+$/g, "");
}

/** Тип зоны по тексту метки; null — это не метка. */
export function labelKind(norm: string, raw?: string): OcrZoneType | null {
    if (!norm) return null;
    const marked = raw !== undefined && raw.trim().endsWith(":");
    if (norm.includes("ВХОД")) return "work_order_incoming";
    if (/^УЧ/.test(norm) && (marked || norm.length <= 3)) return "site";
    if (/^Н[-\/]?З/.test(norm) || /^ЗАКАЗ/.test(norm)) return "work_order_coded";
    if ((/^ИСП/.test(norm) && (marked || norm.length <= 5)) || (/^ТИП/.test(norm) && (marked || norm.length <= 4))) return "research_type";
    if (/^№/.test(norm) || /^НОМЕР/.test(norm) || norm === "N") return "container_number";
    // № на этикетке OCR читает как Jg/Ng: маркер с цифрой сразу за ним.
    if (/^(JG|NG|N9|NO|NЁ|JЁ|ЈЁ|JE|ЈE)[0-9]/.test(norm)) return "container_number";
    return null;
}

/** Номер пробы, а не Н/З: формат пробы плюс не меньше 6 цифр. */
export function isSampleToken(raw: string): boolean {
    if (!looksLikeSample(raw)) return false;
    return ((raw ?? "").match(/\d/g) ?? []).length >= 6;
}

/** Н/З по формату: буквы + 2..5 цифр (у пробы цифр больше). */
function isWorkOrderToken(raw: string): boolean {
    if (isSampleToken(raw)) return false;
    const cleaned = normText(raw).replace(/\([^)]*\)/g, "");
    if (/^(?:\d{1,3}-)?[A-ZА-Я]{2,6}-?\d{2,6}$/.test(cleaned)) return true;
    return normalizeWorkOrder(cleaned) !== null;
}

function sameRow(a: Item, b: Item): boolean {
    return Math.abs(a.cy - b.cy) <= Math.max(a.rect.h, b.rect.h) * 0.6;
}

function unionRect(items: Item[]): Rect {
    const x = Math.min(...items.map((i) => i.rect.x));
    const y = Math.min(...items.map((i) => i.rect.y));
    const right = Math.max(...items.map((i) => i.rect.x + i.rect.w));
    const bottom = Math.max(...items.map((i) => i.rect.y + i.rect.h));
    return { x, y, w: right - x, h: bottom - y };
}

function padRect(r: Rect, pad: number): Rect {
    return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 };
}

function valuesFor(label: Item, items: Item[], medianW: number, kind: OcrZoneType): Item[] {
    const candidates = items
        .filter(
            (i) => i.id !== label.id && i.cx > label.rect.x + label.rect.w * 0.8 && sameRow(label, i),
        )
        .sort((a, b) => a.cx - b.cx);
    const out: Item[] = [];
    let prevRight = label.rect.x + label.rect.w;
    for (const c of candidates) {
        const ck = labelKind(c.norm, c.text);
        if (ck) {
            if (kind === "work_order_coded" && (c.norm === "№" || c.norm === "N")) continue;
            break;
        }
        if (c.rect.x - prevRight > medianW * 3) break;
        out.push(c);
        prevRight = c.rect.x + c.rect.w;
    }
    return out;
}

function clusterColumns(items: Item[], tolerance: number): Item[][] {
    const sorted = [...items].sort((a, b) => a.cx - b.cx);
    const groups: Item[][] = [];
    for (const it of sorted) {
        const g = groups.find((gr) => Math.abs(gr[0].cx - it.cx) <= tolerance);
        if (g) g.push(it);
        else groups.push([it]);
    }
    return groups;
}

function rowsOf(items: Item[]): Item[][] {
    const sorted = [...items].sort((a, b) => a.cy - b.cy || a.cx - b.cx);
    const rows: Item[][] = [];
    for (const it of sorted) {
        const row = rows.find((r) => sameRow(r[0], it));
        if (row) row.push(it);
        else rows.push([it]);
    }
    return rows;
}

/** Сравнительный вид: регистр, ё, пробелы и разделители долой. */
function sq(s: string): string {
    return (s ?? "").toUpperCase().replace(/Ё/g, "Е").replace(/[\s.,\-–—]/g, "");
}

/** Код типа исследования: точное совпадение, затем перестановка букв (ДГ и ГД). */
export function matchResearchCode(
    raw: string,
    types: { code: string; name: string }[],
): string | null {
    const t = sq(raw);
    if (!t) return null;
    const exact = types.find((r) => sq(r.code) === t || sq(r.name) === t);
    if (exact) return exact.code;
    if (t.length < 2 || t.length > 4) return null;
    const key = [...t].sort().join("");
    const hits = types
        .filter((r) => sq(r.code).length === t.length && [...sq(r.code)].sort().join("") === key)
        .map((r) => r.code)
        .sort();
    return hits[0] ?? null;
}

/** Тип исследования из скобок внутри Н/З: «24-КРУТ 00740 (ДА)» → код. */
export function researchFromParen(
    text: string,
    types: { code: string; name: string }[],
): string | null {
    const groups = (text ?? "").match(/\(([^)]{1,10})\)/g) ?? [];
    for (const g of groups) {
        const code = matchResearchCode(g.slice(1, -1), types);
        if (code) return code;
    }
    return null;
}

/** Участок по префиксу проб: KBS114012119 → KBS, если код есть в справочнике. */
export function siteFromSamplePrefix(
    samples: string[],
    sites: { code: string; name: string }[],
): string | null {
    const counts = new Map<string, number>();
    for (const s of samples ?? []) {
        const m = (s ?? "").match(/^[A-ZА-Я]{2,6}/);
        if (!m) continue;
        counts.set(m[0], (counts.get(m[0]) ?? 0) + 1);
    }
    let best: string | null = null;
    let bestN = 0;
    for (const [pref, n] of counts) {
        if (n > bestN) {
            best = pref;
            bestN = n;
        }
    }
    if (!best) return null;
    const hit = sites.find((x) => sq(x.code) === best);
    return hit ? hit.code : null;
}

/** Участок из текста зоны: точный код/имя или имя внутри текста. */
export function matchSiteCode(
    text: string,
    sites: { code: string; name: string }[],
): string | null {
    const t = sq(text);
    if (!t) return null;
    const exact = sites.find((s) => sq(s.code) === t || sq(s.name) === t);
    if (exact) return exact.code;
    const inner = sites.find((s) => sq(s.name).length >= 4 && t.includes(sq(s.name)));
    return inner ? inner.code : null;
}

/** Черновик разметки по словам OCR и справочникам. */
export function detectZones(
    words: OcrWord[],
    dims?: Size,
    ctx: DetectContext = {},
): AutoDetectResult {
    const items: Item[] = [];
    (words ?? []).forEach((w, id) => {
        const text = (w.text ?? "").trim();
        if (!text) return;
        if ((w.confidence ?? 1) < MIN_CONFIDENCE) return;
        const rect = bboxToRect(w.bbox);
        if (rect.w <= 0 || rect.h <= 0) return;
        items.push({
            id,
            text,
            norm: normText(text),
            rect,
            cx: rect.x + rect.w / 2,
            cy: rect.y + rect.h / 2,
        });
    });
    if (items.length === 0) {
        return { zones: [], found: [], missing: [...WANTED], sampleCount: 0 };
    }

    const bounds: Size =
        dims && dims.w > 0 && dims.h > 0
            ? dims
            : {
                w: Math.max(...items.map((i) => i.rect.x + i.rect.w)),
                h: Math.max(...items.map((i) => i.rect.y + i.rect.h)),
            };
    const widths = items.map((i) => i.rect.w).sort((a, b) => a - b);
    const medianW = widths[Math.floor(widths.length / 2)] || 40;

    const raw: { type: OcrZoneType; rect: Rect }[] = [];
    const taken = new Set<OcrZoneType>();
    const used = new Set<number>();

    const claim = (type: OcrZoneType, group: Item[]) => {
        if (group.length === 0) return;
        raw.push({ type, rect: unionRect(group) });
        taken.add(type);
        group.forEach((i) => used.add(i.id));
    };

    // Пробы помечаем занятыми сразу — контекст не должен забирать их токены.
    const sampleItems = items.filter((i) => isSampleToken(i.text));
    sampleItems.forEach((i) => used.add(i.id));
    const sampleTop = sampleItems.length > 0
        ? Math.min(...sampleItems.map((i) => i.rect.y))
        : Number.POSITIVE_INFINITY;

    // 1. Метки этикетки — самый надёжный путь.
    for (const label of items) {
        if (used.has(label.id)) continue;
        const kind = labelKind(label.norm, label.text);
        if (!kind) continue;
        // № слева от Н-з — разделитель, а не метка тары.
        if ((label.norm === "№" || label.norm === "N") &&
            items.some((i) => i.id !== label.id && i.cx < label.cx && sameRow(label, i) &&
                labelKind(i.norm, i.text) === "work_order_coded")) continue;
        const values = valuesFor(label, items, medianW, kind).filter((i) => !used.has(i.id));
        if (values.length === 0) {
            // Значение внутри метки: №4/2 — зона из одного слова.
            if (kind === "container_number" && /\d/.test(label.norm)) claim(kind, [label]);
            else if (kind === "work_order_coded" &&
                label.text.split(/\s+/).some((t) => isWorkOrderToken(t))) claim(kind, [label]);
            continue;
        }
        claim(kind, [label, ...values]);
    }

    const free = () => items.filter((i) => !used.has(i.id));

    // 2. Тип исследования по справочнику: код или имя целым токеном.
    if (!taken.has("research_type")) {
        const types = ctx.researchTypes ?? [];
        const hit = free().find((i) => matchResearchCode(i.text, types) !== null);
        if (hit) claim("research_type", [hit]);
    }

    // 3. Участок: код/паттерн — целый токен, имя — по строке (многословное).
    if (!taken.has("site")) {
        const tokens = (ctx.sites ?? [])
            .flatMap((s) => [sq(s.code), ...(s.match_patterns ?? []).map(sq)])
            .filter((c) => c.length >= 2);
        const names = (ctx.sites ?? []).map((s) => sq(s.name)).filter((c) => c.length >= 4);
        const byToken = free().find((i) => tokens.includes(sq(i.text)));
        if (byToken) {
            claim("site", [byToken]);
        } else {
            for (const row of rowsOf(free())) {
                const values = row.filter((i) => !labelKind(i.norm, i.text));
                if (values.length < 1) continue;
                const joined = sq(values.map((i) => i.text).join(""));
                if (!names.some((n) => joined.includes(n))) continue;
                claim("site", values);
                break;
            }
        }
    }

    // 4. Н/З: из известных заказов или по формату, выше таблицы проб.
    if (!taken.has("work_order_coded")) {
        const known = (ctx.workOrders ?? []).map(sq);
        const hit =
            free().find((i) => known.includes(sq(i.text))) ??
            free().find((i) => isWorkOrderToken(i.text) && i.rect.y < sampleTop);
        if (hit) claim("work_order_coded", [hit]);
    }

    // 5. Номер тары: сокращение типа с номером, иначе число выше таблицы.
    if (!taken.has("container_number")) {
        const types = ctx.containerTypes ?? [];
        const withType = free().find(
            (i) => parseContainerLabel(i.text, types).containerType !== null,
        );
        // 6 ящ. — тип и номер в соседних словах: склеиваем пару.
        let pairHit: Item[] | null = null;
        if (!withType) {
            const fr = free();
            for (const x of fr) {
                for (const y of fr) {
                    if (x.id === y.id || y.rect.x < x.rect.x || !sameRow(x, y)) continue;
                    if (y.rect.x - (x.rect.x + x.rect.w) > medianW * 2) continue;
                    if (parseContainerLabel(x.text + " " + y.text, types).containerType !== null) {
                        pairHit = [x, y];
                        break;
                    }
                }
                if (pairHit) break;
            }
        }
        // Цифра между колонками проб — номер тары (рукописная «4» на 81).
        const cols = clusterColumns(sampleItems, medianW * 0.5)
            .map((g) => unionRect(g))
            .sort((p, q) => p.x - q.x);
        let between: Item | undefined;
        // Зазор работает только на старых двухколоночных этикетках (81);
        // на новых многоколоночных (74) там лежит нумерация п/п.
        for (let i = 0; cols.length === 2 && i + 1 < cols.length && !between; i++) {
            const lo = cols[i].x + cols[i].w;
            const hi = cols[i + 1].x;
            const cands = free().filter(
                (it) => /^\d{1,6}$/.test(it.norm) && it.cx > lo && it.cx < hi,
            );
            // Одиночная цифра в зазоре — тара; вертикальный ряд — нумерация строк.
            if (cands.length === 1) between = cands[0];
        }
        const numeric = between ?? free()
            .filter((i) => /^\d{1,6}$/.test(i.norm) && i.rect.y + i.rect.h <= sampleTop)
            .sort((a, b) => a.rect.y - b.rect.y)[0];
        if (pairHit) claim("container_number", pairHit);
        else {
            const hit = withType ?? numeric;
            if (hit) claim("container_number", [hit]);
        }
    }

    // 6. Зоны проб по колонкам таблицы.
    for (const cluster of clusterColumns(sampleItems, medianW * 0.5)) {
        raw.push({ type: "sample", rect: unionRect(cluster) });
    }

    const zones: OcrZone[] = [];
    for (const r of raw) {
        const padded = clampRect(padRect(r.rect, PAD), bounds);
        if (padded.w < 4 || padded.h < 4) continue;
        zones.push({ type: r.type, bbox: rectToBbox(padded), source: "manual" });
    }

    const found = Array.from(new Set(zones.map((z) => z.type)));
    return {
        zones,
        found,
        missing: WANTED.filter((t) => !found.includes(t)),
        sampleCount: sampleItems.length,
    };
}