/**
 * Разрешение склейки строк (classifier-registry, заход 3).
 *
 * Авто-предложение двух номеров ТОЛЬКО когда однозначно:
 *  - ориентация вертикальная (одна колонка/скважина);
 *  - соседи сверху/снизу с одинаковыми prefix+middle;
 *  - между ними ровно expected пропущенных целых.
 * Иначе (пропуски на этикетке, разные скважины, горизонтальная склейка)
 * confident=false → чтение пикселей вручную или re-OCR половин.
 * Чистая логика, без UI — покрывается тестами.
 */
export interface Neighbor {
    prefix: string;
    middle: string;
    seq: number;
}

export type Orientation = "vertical" | "horizontal" | "unknown";

export function bboxDims(bbox: number[][]): { w: number; h: number } {
    const xs = (bbox ?? []).map((p) => p[0]);
    const ys = (bbox ?? []).map((p) => p[1]);
    return {
        w: xs.length ? Math.max(...xs) - Math.min(...xs) : 0,
        h: ys.length ? Math.max(...ys) - Math.min(...ys) : 0,
    };
}

export function mergedOrientation(
    bbox: number[][],
    pitch: number,
    colWidth: number,
): Orientation {
    const { w, h } = bboxDims(bbox);
    if (colWidth > 0 && w > colWidth * 1.6) return "horizontal";
    if (pitch > 0 && h > pitch * 1.6) return "vertical";
    return "unknown";
}

export interface MergedGuess {
    seqs: number[];
    confident: boolean;
}

export function inferMergedSeqs(args: {
    above: Neighbor | null;
    below: Neighbor | null;
    expected: number;
    orientation: Orientation;
}): MergedGuess {
    const { above, below, expected, orientation } = args;
    if (orientation !== "vertical") return { seqs: [], confident: false };
    if (!above || !below) return { seqs: [], confident: false };
    if (above.prefix !== below.prefix || above.middle !== below.middle) {
        return { seqs: [], confident: false };
    }
    const lo = Math.min(above.seq, below.seq);
    const hi = Math.max(above.seq, below.seq);
    const missing: number[] = [];
    for (let i = lo + 1; i < hi; i++) missing.push(i);
    if (missing.length !== expected) return { seqs: [], confident: false };
    return { seqs: missing, confident: true };
}