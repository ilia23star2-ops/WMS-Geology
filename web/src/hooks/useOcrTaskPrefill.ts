/**
 * Предзаполнение формы проверки из распознанных данных OCR.
 * per-row заход 7: список проб строится из анализатора фото (одна проба =
 * строка с сырым текстом, номер = бейдж), а не из extracted.samples —
 * счётчик списка = счётчик фото 1:1. Нечинимые → raw-строки (красные).
 */
import { useEffect, useState } from "react";

import type { OcrTask, OcrWord } from "../api/ocr";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { newRangeId } from "../utils/ocrRangeHelpers";
import { analyzeSamples } from "../utils/sampleAnalyzer";
import { buildPerRow } from "../utils/samplePerRow";
import { normalizeWorkOrder } from "../utils/zoneExtract";

interface CatalogSite { id: number; code: string; name: string }
interface CatalogResearchType { id: number; code: string; name: string }
interface CatalogContainerType { id: number; name: string }

interface Options {
    task: OcrTask | undefined;
    words: OcrWord[];
    sites: CatalogSite[] | undefined;
    researchTypes: CatalogResearchType[] | undefined;
    containerTypes: CatalogContainerType[] | undefined;
    laboratoryPrefixes: string[];
    siteMatchPatterns: string[];
    containerNumber: string;
    setSiteName: (v: string) => void;
    setResearchTypeName: (v: string) => void;
    setContainerTypeName: (v: string) => void;
    setWorkOrderCoded: (v: string) => void;
    setWorkOrderIncoming: (v: string) => void;
    setContainerNumber: (v: string) => void;
    setRanges: (v: RangeEntry[]) => void;
    setParseErrors: (v: string[]) => void;
}

export function useOcrTaskPrefill({
    task,
    words,
    sites,
    researchTypes,
    containerTypes,
    laboratoryPrefixes,
    siteMatchPatterns,
    containerNumber,
    setSiteName,
    setResearchTypeName,
    setContainerTypeName,
    setWorkOrderCoded,
    setWorkOrderIncoming,
    setContainerNumber,
    setRanges,
    setParseErrors,
}: Options) {
    const [prefilled, setPrefilled] = useState(false);

    useEffect(() => {
        if (!task || prefilled) return;
        const ex = task.raw_ocr_data?.extracted;
        if (!ex) {
            setPrefilled(true);
            return;
        }
        if (ex.work_order_coded) setWorkOrderCoded(normalizeWorkOrder(ex.work_order_coded) ?? ex.work_order_coded);
        if (ex.work_order_incoming) setWorkOrderIncoming(normalizeWorkOrder(ex.work_order_incoming) ?? ex.work_order_incoming);
        if (!sites || !researchTypes || !containerTypes) return;
        if (ex.container_number) setContainerNumber(ex.container_number);
        if (ex.site) {
            const s = sites.find((x) => x.code === ex.site);
            setSiteName(s ? `${s.code} — ${s.name}` : ex.site);
        }
        if (ex.container_type) setContainerTypeName(ex.container_type);
        if (ex.research_type) {
            const rt = researchTypes.find(
                (x) => x.code === ex.research_type || x.name === ex.research_type,
            );
            setResearchTypeName(rt ? `${rt.code} — ${rt.name}` : ex.research_type);
        }
        if (words.length > 0) {
            const prefixes = [...laboratoryPrefixes, ...siteMatchPatterns];
            const res = analyzeSamples(words, [], prefixes, undefined);
            const pr = buildPerRow(res, words, {
                laboratoryPrefixes,
                siteMatchPatterns,
                hasIncomingWorkOrder: (ex.work_order_incoming ?? "").trim() !== "",
            });
            const parsed: RangeEntry[] = [...pr.rows];
            const errors: string[] = [];
            for (const raw of pr.raw) {
                errors.push(raw.raw);
                parsed.push({
                    id: newRangeId(),
                    rawInput: raw.raw,
                    prefix: "",
                    middle: raw.raw,
                    sequenceFrom: 1,
                    sequenceTo: 1,
                    sequenceDigits: 1,
                    wellName: null,
                    allSeqs: [1],
                    skippedSeqs: [],
                    selectedSeqs: [],
                });
            }
            setRanges(parsed);
            setParseErrors(errors);
        }
        setPrefilled(true);
    }, [task, prefilled, sites, researchTypes, containerTypes, laboratoryPrefixes, siteMatchPatterns, words]);

    // Номер тары из текста, если OCR не отдал его в extracted.
    useEffect(() => {
        if (!task?.raw_ocr_data?.text) return;
        if (containerNumber) return;
        const m = task.raw_ocr_data.text.match(/\b[TТ][-–]?\d{2,6}\b/);
        if (m) setContainerNumber(m[0]);
    }, [task, containerNumber]);
}