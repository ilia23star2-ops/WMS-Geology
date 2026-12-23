/**
 * Рисование зон на фото в web (6e-2-web-5, авто-зоны 5-c, справочники 5-d).
 * Черновик разметки живёт в браузере: «Авто-зоны» строит его по словам OCR
 * и справочникам, «Применить к полям» извлекает значения (включая тип тары
 * из сокращения «Ящ.1»), «Сохранить» отправляет разметку на сервер.
 */
import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type Dispatch,
    type SetStateAction,
} from "react";

import {
    OCR_ZONE_LABELS,
    type OcrTask,
    type OcrWord,
    type OcrZone,
    type OcrZoneType,
} from "../api/ocr";
import { rereadFieldPatch, useRereadZone, useSaveOcrZones, withRereadValue, zonesNeedingReread, type OcrRereadResult } from "../api/ocrZones";
import type { RangeEntry } from "../components/ocr/RangesTable";
import { parseSampleInput } from "../utils/parseSampleInput";
import { preNormalize } from "../utils/samplePreNormalize";
import { makeAllSeqs, newRangeId } from "../utils/ocrRangeHelpers";
import { makeRawRows } from "../utils/ocrTokenEdits";
import { rangeNumberSet } from "../utils/ocrSampleAudit";
import {
    extractFromZones,
    joinZoneText,
    wordsInZone,
    type ZoneExtracted,
} from "../utils/zoneExtract";
import { detectZones, matchResearchCode, matchSiteCode, researchFromParen, siteFromSamplePrefix } from "../utils/zoneAutoDetect";
import { compareZoneSets } from "../utils/zoneCompare";
import { validateZones, zonePresence } from "../utils/zoneValidate";
import { compactList, shouldAutoFill } from "../utils/zoneNotice";
import { mergeMissingZones } from "../utils/zoneAutofill";
import { shouldAutoSaveZones } from "../utils/zoneAutoSave";
import { fieldsToClear } from "../utils/zoneClearReset";

interface CatalogSite {
    id: number;
    code: string;
    name: string;
    match_patterns?: string[];
}

interface CatalogResearchType {
    id: number;
    code: string;
    name: string;
}

interface Options {
    task: OcrTask | undefined;
    words: OcrWord[];
    ranges: RangeEntry[];
    setRanges: Dispatch<SetStateAction<RangeEntry[]>>;
    laboratoryPrefixes: string[];
    siteMatchPatterns: string[];
    workOrderIncoming: string;
    siteName: string;
    researchTypeName: string;
    workOrderCoded: string;
    containerNumber: string;
    containerTypeName: string;
    sites: CatalogSite[] | undefined;
    researchTypes: CatalogResearchType[] | undefined;
    containerTypes: string[];
    setSiteName: (v: string) => void;
    setResearchTypeName: (v: string) => void;
    setContainerTypeName: (v: string) => void;
    setWorkOrderCoded: (v: string) => void;
    setWorkOrderIncoming: (v: string) => void;
    setContainerNumber: (v: string) => void;
}

export type DrawMode = "view" | "draw";

/** Регистр и пробелы — для сравнения номеров без фиксов префиксов. */
function canon(s: string): string {
    return (s ?? "").toUpperCase().replace(/\s+/g, "");
}

export function useZoneDrawing({
    task,
    words,
    ranges,
    setRanges,
    laboratoryPrefixes,
    siteMatchPatterns,
    workOrderIncoming,
    siteName,
    researchTypeName,
    workOrderCoded,
    containerNumber,
    containerTypeName,
    sites,
    researchTypes,
    containerTypes,
    setSiteName,
    setResearchTypeName,
    setContainerTypeName,
    setWorkOrderCoded,
    setWorkOrderIncoming,
    setContainerNumber,
}: Options) {
    const [mode, setMode] = useState<DrawMode>("view");
    const [type, setType] = useState<OcrZoneType>("sample");
    const [zones, setZones] = useState<OcrZone[]>(task?.zones ?? []);
    const [notice, setNotice] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [savedCount, setSavedCount] = useState<number | null>(null);
    const [applying, setApplying] = useState(false);
    const applyingRef = useRef(false);
    const clearedRef = useRef(false);
    const lastAutoRef = useRef<Record<string, string>>({});
    const [rereadValues, setRereadValues] = useState<Record<string, string>>({});
    const saveZones = useSaveOcrZones(task?.id ?? null);
    const rereadZone = useRereadZone(task?.id ?? null);

    const taskId = task?.id ?? 0;
    // Синхронизация только при смене задачи — черновик не перезатираем.
    useEffect(() => {
        setZones(task?.zones ?? []);
        setBaseline(task?.zones ?? []);
        setNotice(null);
        setError(null);
        setSavedCount(null);
        setMode("view");
        clearedRef.current = false;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [taskId]);


    // Авто-зоны сразу после OCR: один раз на задачу, если разметки нет.
    const autoRanFor = useRef<number | null>(null);
    const autoHadCatalogs = useRef<boolean>(false);
    useEffect(() => {
        if (taskId === 0 || words.length === 0) return;
        const catalogsReady = !!researchTypes && !!sites;
        const rerunForCatalogs = autoRanFor.current === taskId && autoHadCatalogs.current === false && catalogsReady;
        if (autoRanFor.current === taskId && !rerunForCatalogs) return;
        autoRanFor.current = taskId;
        autoHadCatalogs.current = catalogsReady;
        const res = detectZones(words, undefined, {
            researchTypes,
            containerTypes,
            sites,
        });
        const savedZones = task?.zones ?? [];
        if (savedZones.length > 0) {
            // Разметка есть — не перетираем, только проверяем полноту.
            const cmp = compareZoneSets(
                res.zones.map((z) => z.type),
                savedZones.map((z) => z.type),
                res.sampleCount,
                extractFromZones(words, savedZones, containerTypes).samples.length,
            );
            const fill = mergeMissingZones(savedZones, res.zones);
            if (fill.addedTypes.length > 0) {
                setZones(fill.merged);
                setSavedCount(null);
                const addedLabels = fill.addedTypes.map((x) => OCR_ZONE_LABELS[x]).join(", ");
                const restMissing = cmp.missingTypes.filter((x) => !fill.addedTypes.includes(x));
                setNotice(
                    "Добавлены отсутствующие зоны: " + addedLabels +
                        (restMissing.length > 0 ? ". Не отмечены: " + restMissing.map((x) => OCR_ZONE_LABELS[x]).join(", ") : "") +
                        ". Ручные не тронуты — проверь и нажми «Сохранить».",
                );
            } else if (cmp.hasIssues) {
                const missLabels = cmp.missingTypes.map((x) => OCR_ZONE_LABELS[x]).join(", ");
                setNotice(
                    "Проверка зон: авто-детект нашёл больше, чем размечено." +
                        (missLabels ? " Не отмечены: " + missLabels + "." : "") +
                        (cmp.sampleGap > 0 ? " Номеров проб у авто на " + cmp.sampleGap + " больше." : "") +
                        " Нажми «Авто-зоны» для перестройки или дорисуй вручную.",
                );
            }
            return;
        }
        if (res.zones.length === 0) {
            setError(
                "Авто-зоны не найдены: нет меток («Уч:», «Н/З:», «Исп:», «№:»), значений справочников и номеров проб. Нажми «Авто-зоны» после ручной правки или нарисуй зоны сам.",
            );
            return;
        }
        setZones((prev) => (prev.length > 0 ? mergeMissingZones(prev, res.zones).merged : res.zones));
        setSavedCount(null);
        const labels = res.found.map((x) => OCR_ZONE_LABELS[x]).join(", ");
        setNotice(
            "Авто-зоны построены автоматически: " + res.zones.length + " (" + labels + "). " +
                "Номеров проб: " + res.sampleCount + ". Проверь рамки и нажми «Применить к полям».",
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [taskId, words, researchTypes, sites]);

    const [baseline, setBaseline] = useState<OcrZone[]>(task?.zones ?? []);
    const dirty = useMemo(
        () => JSON.stringify(zones) !== JSON.stringify(baseline),
        [zones, baseline],
    );

    // Авто-применение и авто-сохранение при изменениях (П2 zones-autosave, режим А).
    const autoTimer = useRef<number | null>(null);
    useEffect(() => {
        if (!shouldAutoSaveZones({
            taskId,
            wordCount: words.length,
            zoneCount: zones.length,
            cleared: clearedRef.current,
            catalogsReady: !!sites && !!researchTypes,
            prefixCount: laboratoryPrefixes.length,
        })) return;
        if (saveZones.isPending) return;
        if (autoTimer.current !== null) window.clearTimeout(autoTimer.current);
        autoTimer.current = window.setTimeout(() => {
            autoTimer.current = null;
            if (zones.length > 0) void apply();
            if (dirty) saveZones.mutate(zones, {
                onSuccess: (res) => { setSavedCount(res.zones_count); setBaseline(zones); clearedRef.current = false; },
                onError: (e) => setError((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? String(e)),
            });
        }, 900);
        return () => {
            if (autoTimer.current !== null) window.clearTimeout(autoTimer.current);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [taskId, words, zones, sites, researchTypes, laboratoryPrefixes, dirty, saveZones.isPending]);
    const extracted: ZoneExtracted = useMemo(
        () => extractFromZones(words, zones, containerTypes),
        [words, zones, containerTypes],
    );

    const presence = useMemo(() => zonePresence(zones, { siteDerived: siteName.trim() !== "" }), [zones, siteName]);

    const validation = useMemo(() => validateZones(words, zones, rereadValues), [words, zones, rereadValues]);

    const previewCount =
        [
            extracted.work_order_coded,
            extracted.work_order_incoming,
            extracted.container_number,
            extracted.container_type,
            extracted.research_type,
            extracted.site,
        ].filter(Boolean).length + extracted.samples.length;

    /** bbox уже обрезан и раздвинут компонентом (он знает размеры фото). */
    const addZone = (bbox: number[][]) => {
        setZones((prev) => [...prev, { type, bbox, source: "manual" }]);
        setNotice(null);
        setSavedCount(null);
    };

    const removeZone = (index: number) => {
        setZones((prev) => prev.filter((_, i) => i !== index));
        setNotice(null);
    };

    const changeType = (index: number, next: OcrZoneType) => {
        setZones((prev) => prev.map((z, i) => (i === index ? { ...z, type: next } : z)));
    };

    const clear = () => {
        clearedRef.current = true;
        const reset = fieldsToClear({
            work_order_coded: workOrderCoded,
            work_order_incoming: workOrderIncoming,
            container_number: containerNumber,
            container_type: containerTypeName,
            research_type: researchTypeName,
            site: siteName,
        });
        if (reset.includes("work_order_coded")) setWorkOrderCoded("");
        if (reset.includes("work_order_incoming")) setWorkOrderIncoming("");
        if (reset.includes("container_number")) setContainerNumber("");
        if (reset.includes("container_type")) setContainerTypeName("");
        if (reset.includes("research_type")) setResearchTypeName("");
        if (reset.includes("site")) setSiteName("");
        lastAutoRef.current = {};
        setRanges([]);
        setZones([]);
        setNotice("Разметка очищена — сохраняю пустой набор на сервере.");
        saveZones.mutate([], {
            onSuccess: (res) => {
                setSavedCount(res.zones_count);
                setBaseline([]);
                clearedRef.current = false;
                setNotice("Очищено · шапка и список сброшены, пустой набор сохранён.");
            },
            onError: (e) => setError((e as { response?: { data?: { error?: string } } })?.response?.data?.error ?? String(e)),
        });
    };

    const reset = () => {
        clearedRef.current = false;
        setZones(baseline);
        setNotice("Вернул разметку, которая пришла с фото.");
        setError(null);
    };

    /** Авто-разметка: метки этикетки + контекст справочников. */
    const autoDetect = () => {
        setError(null);
        const res = detectZones(words, undefined, {
            researchTypes,
            containerTypes,
            sites,
        });
        if (res.zones.length === 0) {
            setNotice(null);
            setError(
                "Не нашёл ни меток («Уч:», «Н/З:», «Исп:», «№:»), ни значений из справочников, ни номеров проб — нарисуй зоны вручную.",
            );
            return;
        }
        setZones((prev) => (prev.length > 0 ? mergeMissingZones(prev, res.zones).merged : res.zones));
        setSavedCount(null);
        setMode("draw");
        const labels = res.found.map((t) => OCR_ZONE_LABELS[t]).join(", ");
        const missing = res.missing.map((t) => OCR_ZONE_LABELS[t]).join(", ");
        setNotice(
            `Авто-зоны: ${res.zones.length} (${labels}). Номеров проб найдено: ${res.sampleCount}.` +
            (missing ? ` Не нашёл: ${missing} — дорисуй вручную.` : "") +
            " Проверь рамки и нажми «Применить к полям».",
        );
    };

    const apply = async () => {
        if (applyingRef.current) return;
        applyingRef.current = true;
        setApplying(true);
        setError(null);
        if (zones.length === 0) {
            setError("Нарисуй хотя бы одну зону или нажми «Авто-зоны».");
            setApplying(false);
            applyingRef.current = false;
            return;
        }
        const ex = extractFromZones(words, zones, containerTypes);
        const filled: string[] = [];

        if (ex.work_order_coded && shouldAutoFill(workOrderCoded, lastAutoRef.current.work_order_coded)) {
            setWorkOrderCoded(ex.work_order_coded);
            lastAutoRef.current.work_order_coded = ex.work_order_coded;
            filled.push("Н/З");
        }
        if (ex.work_order_incoming && shouldAutoFill(workOrderIncoming, lastAutoRef.current.work_order_incoming)) {
            setWorkOrderIncoming(ex.work_order_incoming);
            lastAutoRef.current.work_order_incoming = ex.work_order_incoming;
            filled.push("Н/З входящий");
        }
        if (ex.container_number && shouldAutoFill(containerNumber, lastAutoRef.current.container_number)) {
            setContainerNumber(ex.container_number);
            lastAutoRef.current.container_number = ex.container_number;
            filled.push("№ тары");
        }
        if (ex.container_type && shouldAutoFill(containerTypeName, lastAutoRef.current.container_type)) {
            setContainerTypeName(ex.container_type);
            lastAutoRef.current.container_type = ex.container_type;
            filled.push("тип тары");
        }
        if (ex.research_type && shouldAutoFill(researchTypeName, lastAutoRef.current.research_type)) {
            const code = matchResearchCode(ex.research_type, researchTypes ?? []);
            const rt = researchTypes?.find((x) => x.code === code);
            const val = rt ? rt.code + " — " + rt.name : ex.research_type;
            setResearchTypeName(val);
            lastAutoRef.current.research_type = val;
            filled.push("ТИ");
        } else if (!ex.research_type) {
            const wz = zones.find((z) => z.type === "work_order_coded");
            const wtext = wz ? joinZoneText(wordsInZone(words, wz.bbox)) : "";
            const pc = researchFromParen(wtext, researchTypes ?? []);
            if (pc && shouldAutoFill(researchTypeName, lastAutoRef.current.research_type)) {
                const rt = researchTypes?.find((x) => x.code === pc);
                const val = rt ? rt.code + " — " + rt.name : pc;
                setResearchTypeName(val);
                lastAutoRef.current.research_type = val;
                filled.push("ТИ");
            }
        }
        if (ex.site && shouldAutoFill(siteName, lastAutoRef.current.site)) {
            const code = matchSiteCode(ex.site, sites ?? []);
            const s = sites?.find((x) => x.code === code);
            const val = s ? s.code + " — " + s.name : ex.site;
            setSiteName(val);
            lastAutoRef.current.site = val;
            filled.push("участок");
        }
        else {
            const sc = siteFromSamplePrefix(ex.samples, sites ?? []);
            if (sc && shouldAutoFill(siteName, lastAutoRef.current.site)) {
                const s = sites?.find((x) => x.code === sc);
                const val = s ? s.code + " — " + s.name : sc;
                setSiteName(val);
                lastAutoRef.current.site = val;
                filled.push("участок");
            }
        }
        const existing = new Set([...rangeNumberSet(ranges)].map(canon));
        const opts = {
            laboratoryPrefixes,
            siteMatchPatterns,
            hasIncomingWorkOrder: workOrderIncoming.trim() !== "",
        };
        const added: RangeEntry[] = [];
        const failed: string[] = [];
        for (const num of ex.samples) {
            const clean = preNormalize(num, [...laboratoryPrefixes, ...siteMatchPatterns]).clean;
            const parsed = parseSampleInput(clean, opts);
            if (!parsed.ok) {
                failed.push(num);
                continue;
            }
            const v = parsed.value;
            const allSeqs = makeAllSeqs(v.sequenceFrom, v.sequenceTo);
            const nums = allSeqs.map(
                (i) => canon(`${v.prefix}${v.middle}${String(i).padStart(v.sequenceDigits, "0")}`),
            );
            if (nums.every((n) => existing.has(n))) continue;
            nums.forEach((n) => existing.add(n));
            added.push({
                id: newRangeId(),
                rawInput: num,
                ...v,
                allSeqs,
                skippedSeqs: [],
                selectedSeqs: [],
            });
        }
        const rawRows = makeRawRows(failed, ranges.map((r) => r.rawInput));
        if (added.length > 0 || rawRows.length > 0) {
            setRanges((prev) => {
                const have = new Set([...rangeNumberSet(prev)].map(canon));
                const add = added.filter((r) => r.allSeqs.some((i) => !have.has(canon(r.prefix + r.middle + String(i).padStart(r.sequenceDigits, "0")))));
                const raw = rawRows.filter((r) => !prev.some((p) => p.rawInput === r.rawInput));
                return add.length > 0 || raw.length > 0 ? [...prev, ...add, ...raw] : prev;
            });
        }
        const needs = zonesNeedingReread(zones, ex);
        const rereadLabels: string[] = [];
        for (const need of needs) {
            try {
                const res = await rereadZone.mutateAsync(need.index);
                if (rereadFieldPatch(need.zoneType, res)) {
                    applyReread(need.zoneType, res);
                    rereadLabels.push(OCR_ZONE_LABELS[need.zoneType as OcrZoneType]);
                }
            } catch {
                /* зона не перечиталась — пропускаем, оператор добьёт кнопкой */
            }
        }

        const parts: string[] = [];
        if (filled.length > 0) parts.push(`поля: ${filled.join(", ")}`);
        if (failed.length > 0) parts.push("не разобрано: " + compactList(failed));
        if (rereadLabels.length > 0) parts.push("перечитано: " + rereadLabels.join(", "));
        setNotice(null);
        setApplying(false);
        applyingRef.current = false;
    };

    /** Перечтение зоны → сразу в поле шапки (П4 zone-reread-web). */
    const applyReread = (zoneType: OcrZoneType, result: OcrRereadResult) => {
        const patch = rereadFieldPatch(zoneType, result);
        if (!patch) return;
        setRereadValues((prev) => withRereadValue(prev, patch.field, patch.value));
        lastAutoRef.current[patch.field] = patch.value;
        if (patch.field === "container_number") setContainerNumber(patch.value);
        else if (patch.field === "work_order_coded") setWorkOrderCoded(patch.value);
        else if (patch.field === "work_order_incoming") setWorkOrderIncoming(patch.value);
        else if (patch.field === "research_type") {
            const code = matchResearchCode(patch.value, researchTypes ?? []);
            const rt = researchTypes?.find((x) => x.code === code);
            setResearchTypeName(rt ? rt.code + " — " + rt.name : patch.value);
        } else if (patch.field === "site") {
            const code = matchSiteCode(patch.value, sites ?? []);
            const s = sites?.find((x) => x.code === code);
            setSiteName(s ? s.code + " — " + s.name : patch.value);
        }
    };

    const save = () => {
        setError(null);
        saveZones.mutate(zones, {
            onSuccess: (res) => {
                setSavedCount(res.zones_count);
                setBaseline(zones);
                setNotice(`Разметка сохранена на сервере: зон ${res.zones_count}.`);
            },
            onError: (e) => {
                setError(
                    (e as { response?: { data?: { error?: string } } })
                        ?.response?.data?.error ?? String(e),
                );
            },
        });
    };

    return {
        mode,
        setMode,
        type,
        setType,
        zones,
        dirty,
        extracted,
        validation,
        applying,
        presence,
        previewCount,
        notice,
        error,
        savedCount,
        saving: saveZones.isPending,
        hasWords: words.length > 0,
        addZone,
        removeZone,
        changeType,
        clear,
        reset,
        autoDetect,
        apply,
        applyReread,
        rereadValues,
        save,
    };
}

export type ZoneDrawing = ReturnType<typeof useZoneDrawing>;