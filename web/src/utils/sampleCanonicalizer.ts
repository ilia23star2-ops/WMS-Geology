/**
 * Канонизатор строк (canonicalizer-structural, заход 1).
 * Структура БЕЗ оценок: только зоны проб; одна строка = один bbox + один бейдж;
 * высокий bbox (склейка) режется на несколько строк; несколько слов строки = один bbox;
 * чистка preNormalize; уверенность строки = min слов; порядок по колонкам слева направо.
 * Пустышки НЕ исключает — это делает анализатор. Нет зон проб → пусто (человек рисует).
 * Чистая логика, без UI — покрывается тестами.
 */
import type { OcrWord, OcrZone } from "../api/ocr";
import { preNormalize } from "./samplePreNormalize";

export interface CanonRow {
    badge: number;
    bbox: number[][];
    raw: string;
    clean: string;
    confidence: number;
    split: boolean;
    sourceIndex: number;
}

export interface CanonResult {
    rows: CanonRow[];
    pitch: number;
}

interface Piece {
    bbox: number[][];
    raw: string;
    confidence: number;
    split: boolean;
    sourceIndex: number;
}

const xs = (b: number[][]) => b.map((p) => p[0]);
const ys = (b: number[][]) => b.map((p) => p[1]);
const hOf = (b: number[][]) => (b.length ? Math.max(...ys(b)) - Math.min(...ys(b)) : 0);
const cyOf = (b: number[][]) => (b.length ? (Math.min(...ys(b)) + Math.max(...ys(b))) / 2 : 0);
const minXOf = (b: number[][]) => (b.length ? Math.min(...xs(b)) : 0);
const maxXOf = (b: number[][]) => (b.length ? Math.max(...xs(b)) : 0);

function sampleZones(zones: OcrZone[]): OcrZone[] {
    return (zones ?? []).filter((z) => z.type === "sample" && (z.bbox?.length ?? 0) >= 4);
}

function inZone(b: number[][], z: OcrZone): boolean {
    const X = (minXOf(b) + maxXOf(b)) / 2;
    const Y = cyOf(b);
    return (
        X >= Math.min(...xs(z.bbox)) && X <= Math.max(...xs(z.bbox)) &&
        Y >= Math.min(...ys(z.bbox)) && Y <= Math.max(...ys(z.bbox))
    );
}

function union(bs: number[][][]): number[][] {
    const X = bs.flatMap((b) => xs(b));
    const Y = bs.flatMap((b) => ys(b));
    const x0 = Math.min(...X), x1 = Math.max(...X);
    const y0 = Math.min(...Y), y1 = Math.max(...Y);
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

/** Склейка: высокий bbox режем на k строк; текст остаётся у первой, остальные пустые. */
function piecesOf(w: OcrWord, index: number, pitch: number): Piece[] {
    const H = hOf(w.bbox ?? []);
    const k = pitch > 0 && H > pitch * 1.6 ? Math.max(2, Math.round(H / pitch)) : 1;
    const conf = w.confidence ?? 1;
    if (k === 1) {
        return [{ bbox: w.bbox ?? [], raw: w.text ?? "", confidence: conf, split: false, sourceIndex: index }];
    }
    const x0 = minXOf(w.bbox), x1 = maxXOf(w.bbox);
    const y0 = Math.min(...ys(w.bbox));
    const step = H / k;
    const out: Piece[] = [];
    for (let i = 0; i < k; i++) {
        const ya = y0 + step * i, yb = y0 + step * (i + 1);
        out.push({
            bbox: [[x0, ya], [x1, ya], [x1, yb], [x0, yb]],
            raw: i === 0 ? (w.text ?? "") : "",
            confidence: conf,
            split: true,
            sourceIndex: index,
        });
    }
    return out;
}

const CYR_LAT: Record<string, string> = { А:"A", В:"B", Б:"B", Е:"E", Э:"E", Ё:"E", К:"K", М:"M", Н:"H", О:"O", Р:"P", С:"C", Т:"T", У:"Y", Х:"X", І:"I", Ѕ:"S", Ј:"J" };
/** В пробах только латиница: кириллица = ошибка OCR, меняем по визуальному двойнику. */
export function cyrToLat(s: string): string {
    return s.replace(/[А-ЯЁІЅЈ]/g, (ch) => CYR_LAT[ch] ?? ch);
}

export function canonicalizeRows(
    words: OcrWord[],
    zones: OcrZone[],
    prefixes: string[] = [],
): CanonResult {
    const sz = sampleZones(zones);
    if (sz.length === 0) return { rows: [], pitch: 0 };
    const usable = (words ?? [])
        .map((w, i) => ({ w, i }))
        .filter(({ w }) => sz.some((z) => inZone(w.bbox ?? [], z)));
    if (usable.length === 0) return { rows: [], pitch: 0 };

    const heights = usable.map(({ w }) => hOf(w.bbox ?? [])).filter((x) => x > 0).sort((a, b) => a - b);
    const lower = heights.slice(0, Math.ceil(heights.length / 2));
    const pitch = lower.length ? lower[Math.floor(lower.length / 2)] : 0;

    const pieces: Piece[] = [];
    for (const { w, i } of usable) pieces.push(...piecesOf(w, i, pitch));

    const rows: CanonRow[] = [];
    const orderedZones = [...sz].sort((a, b) => minXOf(a.bbox) - minXOf(b.bbox));
    for (const z of orderedZones) {
        const zp = pieces.filter((p) => inZone(p.bbox, z));
        // колонки внутри зоны: разрыв по X больше шага → новая колонка
        const byX = [...zp].sort((a, b) => minXOf(a.bbox) - minXOf(b.bbox));
        const columns: Piece[][] = [];
        for (const p of byX) {
            const last = columns[columns.length - 1];
            if (last) {
                const prevMax = Math.max(...last.map((q) => maxXOf(q.bbox)));
                if (minXOf(p.bbox) - prevMax <= Math.max(20, pitch * 1.5)) {
                    last.push(p);
                    continue;
                }
            }
            columns.push([p]);
        }
        // строки внутри колонки: центр Y в пределах шага → одна строка
        for (const col of columns) {
            const byY = [...col].sort((a, b) => cyOf(a.bbox) - cyOf(b.bbox));
            const lines: Piece[][] = [];
            for (const p of byY) {
                const last = lines[lines.length - 1];
                if (last && Math.abs(cyOf(p.bbox) - cyOf(union(last.map((q) => q.bbox)))) <= Math.max(8, pitch * 0.6)) {
                    last.push(p);
                    continue;
                }
                lines.push([p]);
            }
            for (const line of lines) {
                const raw = line.map((q) => q.raw).filter(Boolean).join(" ");
                rows.push({
                    badge: 0,
                    bbox: union(line.map((q) => q.bbox)),
                    raw,
                    clean: cyrToLat(preNormalize(raw, prefixes).clean),
                    confidence: Math.min(...line.map((q) => q.confidence)),
                    split: line.some((q) => q.split),
                    sourceIndex: line[0].sourceIndex,
                });
            }
        }
    }
    rows.forEach((r, i) => { r.badge = i + 1; });
    return { rows, pitch };
}
/** Lossless-канон одного токена: регистр/пробелы/кириллица→латиница.
 * Цифры и разделители НЕ трогает — правки делает анализатор (палитра А). */
export function canonTokenLossless(raw: string): string {
    return cyrToLat((raw ?? "").toUpperCase().replace(/\s+/g, ""));
}
