/**
 * Позиционный консенсус групп проб (analyzer-consensus, заход 1).
 * Группа = выровненный под участок префикс; голосуют токены модальной длины;
 * вес = confidence × бонус якоря участка; поддержка >=60% иначе позиция "?".
 * Последние SEQ_DIGITS символов (номер пробы) не сравниваются.
 * Одиночные группы не валидируются (консенсус null). Чистая логика, без UI.
 */
import { alignPrefix } from "./sampleConfusables";

export interface ConsensusInput {
    text: string;
    confidence: number;
}

export interface ConsensusResult {
    index: number;
    group: string;
    consensus: string | null;
    deviations: number;
    support: number;
    lowConf: boolean;
    proposed: string | null;
    lengthOutlier: boolean;
    seqAnomaly: boolean;
}

const SEQ_DIGITS = 3;
const SUPPORT_MIN = 0.6;
const CONF_LOW = 0.5;

const prefixOf = (s: string) => s.match(/^[A-Za-z]+/)?.[0] ?? "";

export function analyzeConsensus(
    tokens: ConsensusInput[],
    sitePrefixes: string[],
): ConsensusResult[] {
    const snapped = tokens.map((t) => alignPrefix(t.text, sitePrefixes));
    const groups = new Map<string, number[]>();
    snapped.forEach((s, i) => {
        const k = prefixOf(s);
        const arr = groups.get(k) ?? [];
        arr.push(i);
        groups.set(k, arr);
    });
    const out: ConsensusResult[] = tokens.map((t, i) => ({
        index: i,
        group: prefixOf(snapped[i]),
        consensus: null,
        deviations: 0,
        support: 0,
        lowConf: t.confidence < CONF_LOW,
        proposed: null,
        lengthOutlier: false,
        seqAnomaly: false,
    }));
    for (const [key, idxs] of groups) {
        const lens = idxs.map((i) => tokens[i].text.length).sort((a, b) => a - b);
        const modalLen = lens[Math.floor(lens.length / 2)];
        const voters = idxs.filter((i) => tokens[i].text.length === modalLen);
        const anchor = sitePrefixes.includes(key);
        const posCount = Math.max(0, modalLen - SEQ_DIGITS);
        const chars: string[] = [];
        let supportSum = 0;
        for (let p = 0; p < posCount; p++) {
            const weights = new Map<string, number>();
            let total = 0;
            for (const i of voters) {
                const ch = tokens[i].text[p];
                const w = tokens[i].confidence * (anchor ? 2 : 1);
                weights.set(ch, (weights.get(ch) ?? 0) + w);
                total += w;
            }
            let best = "";
            let bestW = 0;
            for (const [ch, w] of weights) if (w > bestW) { best = ch; bestW = w; }
            const support = total > 0 ? bestW / total : 0;
            supportSum += support;
            chars.push(support >= SUPPORT_MIN ? best : "?");
        }
        const support = posCount > 0 ? supportSum / posCount : 0;
        const confident = chars.filter((c) => c !== "?").length;
        const valid = voters.length >= 2 && confident >= posCount * SUPPORT_MIN;
        const consensus = valid ? chars.join("") : null;
        const seqFlags = new Set<number>();
        let prevSeq = -1;
        for (const i of idxs) {
            const s = parseInt(tokens[i].text.slice(-SEQ_DIGITS), 10);
            if (!isNaN(s)) { if (s <= prevSeq) seqFlags.add(i); prevSeq = s; }
        }
        for (const i of idxs) {
            const t = tokens[i].text;
            let dev = 0;
            if (!valid) dev = posCount;
            else if (t.length !== modalLen) dev = posCount + Math.abs(t.length - modalLen);
            else for (let p = 0; p < posCount; p++) {
                const c = chars[p];
                if (c !== "?" && t[p] !== c) dev++;
            }
            const proposed = valid && consensus !== null && !consensus.includes("?") && dev >= 1 && dev <= 2 && t.length === modalLen
                ? consensus + t.slice(modalLen - SEQ_DIGITS)
                : null;
            out[i] = { ...out[i], consensus, deviations: dev, support, proposed, lengthOutlier: t.length !== modalLen, seqAnomaly: seqFlags.has(i) };
        }
    }
    return out;
}