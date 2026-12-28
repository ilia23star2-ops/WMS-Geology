/**
 * Экран проверки OCR.
 *
 * c-3.x-migration-5c/5d/5f: layout, approve, SmartAutocomplete, подсветка bbox ↔ поля.
 * c-3.x-migration-6e-a3-web-fix: после approve остаёмся на окне.
 * c-3.x-migration-6e-2-web…fix4: легенда зон, аудит проб, мини-зоны фото ↔ строка,
 *   цвета статусов, динамическая готовность + зелёный сигнал.
 * 6e-2-web-fix5: компоненты в components/ocr, хуки предзаполнения и проб.
 * 6e-2-web-fix6: обратный аудит «нет на фото», дубли как блокер.
 * 6e-2-web-fix7: вкладки «Шапка тары» / «Пробы», подсказки под полями,
 *   компактная строка-статус; клик по зоне переключает нужную вкладку.
 * 6e-2-web-fix8: deep-link ?open → карточка тары.
 * 6e-2-web-2: инлайн-правка OCR-токенов на фото — аудит считается по правкам,
 *   исправленная проба добавляется сама (с отменой), вкладки вынесены в ReviewTabs.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
    Alert,
    Box,
    Button,
    CircularProgress,
    FormControlLabel,
    Paper,
    Stack,
    Switch,
    Typography,
} from "@mui/material";

import { useContainerTypes } from "../api/containerTypes";
import {
    useOrganizations,
    useResearchTypes,
    useSites,
} from "../api/catalogs";
import {
    useApproveOcrTask,
    useOcrTask,
    type OcrApprovePayload,
    useOcrBatch,
} from "../api/ocr";
import { useSuggestions } from "../api/suggestions";
import RangeEditDialog from "../components/RangeEditDialog";
import {
    auditSamples,
    normalizeToken,
    rangeNumbers,
    rangeNumberSet,
    type SampleWordLink,
} from "../utils/ocrSampleAudit";
import { checkReadiness, readinessByKey } from "../utils/ocrReadiness";
import { buildSampleGroups } from "../utils/ocrRangeHelpers";
import { useOcrRanges } from "../hooks/useOcrRanges";
import { useOcrTaskPrefill } from "../hooks/useOcrTaskPrefill";
import { useSampleBaseOptions } from "../hooks/useSampleBaseOptions";
import { useOcrTokenEdits } from "../hooks/useOcrTokenEdits";
import { useSampleHints } from "../hooks/useSampleHints";
import ImageWithBboxes from "../components/ocr/ImageWithBboxes";
import ReadinessPanel from "../components/ocr/ReadinessPanel";
import ContainerHeaderFields from "../components/ocr/ContainerHeaderFields";
import SamplesPanel from "../components/ocr/SamplesPanel";
import { useCheckExisting } from "../api/samples";
import { existingNumberSet, existingNumbers, existingRangeIds } from "../utils/dbCrosscheck";
import TokenEditsPanel from "../components/ocr/TokenEditsPanel";
import ReviewTabs, { type ReviewTab } from "../components/ocr/ReviewTabs";
import { useZoneDrawing } from "../hooks/useZoneDrawing";
import { resolvePhotoContainerNumber } from "../api/ocrZones";
import { parseVerdicts } from "../utils/ocrVerdicts";
import { applyWordEdits } from "../utils/wordEdits";
import { buildListPrefill } from "../utils/listPrefill";
import { adaptAnalyzer, analyzeSamples } from "../utils/sampleAnalyzer";
import { sortRangeGroups } from "../utils/rangeSort";
import { useSampleRowsPersist } from "../hooks/useSampleRowsPersist";
import { manualBadgeMap } from "../utils/sampleRows";
import { sampleStatusOf } from "../utils/sampleRows";
import type { RangeEntry } from "../components/ocr/RangesTable";

const HEADER_KEYS = [
    "site",
    "research_type",
    "work_order_coded",
    "container_type",
    "container_number",
    "container_number_photo",
];

export default function OcrReviewPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const parsedTaskId = id ? parseInt(id, 10) : NaN;
    const taskId = Number.isFinite(parsedTaskId) && parsedTaskId > 0 ? parsedTaskId : null;

    const { data: task, isLoading, error } = useOcrTask(taskId);
    const approve = useApproveOcrTask(taskId ?? 0);

    const containerTypes = useContainerTypes();
    const researchTypes = useResearchTypes();
    const sites = useSites();
    const labs = useOrganizations();

    const laboratoryPrefixes = useMemo(
        () => (labs.data ?? []).flatMap((l) => l.prefixes ?? []),
        [labs.data],
    );
    const siteMatchPatterns = useMemo(
        () => (sites.data ?? []).flatMap((s) => s.match_patterns ?? []),
        [sites.data],
    );
    const validPrefixes = useMemo(() => {
        const codes = (sites.data ?? []).map((s) => s.code);
        return [...codes, ...siteMatchPatterns, ...laboratoryPrefixes];
    }, [sites.data, siteMatchPatterns, laboratoryPrefixes]);
    const photoWords = useMemo(() => task?.raw_ocr_data?.words ?? [], [task]);
    const zoneVerdicts = useMemo(
        () => parseVerdicts(task?.raw_ocr_data?.zone_verdicts),
        [task],
    );

    const [siteName, setSiteName] = useState("");
    const [researchTypeName, setResearchTypeName] = useState("");
    const [containerTypeName, setContainerTypeName] = useState("");
    const [workOrderCoded, setWorkOrderCoded] = useState("");
    const [workOrderIncoming, setWorkOrderIncoming] = useState("");
    const [containerNumber, setContainerNumber] = useState("");

    const [activeField, setActiveField] = useState<string | null>(null);
    const [activeSample, setActiveSample] = useState<string | null>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [submitOk, setSubmitOk] = useState<string | null>(null);
    const [showZones, setShowZones] = useState(true);
    const [approvedContainerId, setApprovedContainerId] = useState<number | null>(null);
    const [tab, setTab] = useState<ReviewTab>("header");
    const { data: ocrBatch } = useOcrBatch(task ? task.batch : null);
    const hasSessionCell = ocrBatch?.cell != null;
    const [draft, setDraft] = useState<{ index: number; text: string } | null>(null);

    const rowRefs = useRef<Map<string, HTMLTableRowElement | null>>(new Map());
    const wordRefs = useRef<Map<number, SVGPolygonElement | null>>(new Map());

    const {
        ranges,
        setRanges,
        rangeInput,
        setRangeInput,
        rangeInputError,
        setRangeInputError,
        editingRange,
        setEditingRange,
        setParseErrors,
        rangesByWell,
        sortKey,
        sortDir,
        toggleSort,
        handleAddRange,
        removeSeq,
        bulkStatus,
        bulkRemove,
        setStatus,
        renameSample,
        handleRangeSave,
    } = useOcrRanges({
        laboratoryPrefixes,
        siteMatchPatterns,
        workOrderIncoming,
        onError: setSubmitError,
    });

    const { hadStored } = useSampleRowsPersist(task ? task.id : null, ranges, setRanges);

    useOcrTaskPrefill({
        task,
        sites: sites.data,
        researchTypes: researchTypes.data,
        containerTypes: containerTypes.data,
        containerNumber,
        setSiteName,
        setResearchTypeName,
        setContainerTypeName,
        setWorkOrderCoded,
        setWorkOrderIncoming,
        setContainerNumber,
    });

    const tokenEdits = useOcrTokenEdits({
        taskId: Number(id ?? 0),
        words: photoWords,
        ranges,
        setRanges,
        laboratoryPrefixes,
        siteMatchPatterns,
        workOrderIncoming,
    });

    const auditWords = useMemo(
        () => applyWordEdits(photoWords, tokenEdits.edits),
        [photoWords, tokenEdits.edits],
    );
    const zoneDrawing = useZoneDrawing({
        containerTypes: (containerTypes.data ?? []).map((c) => c.name),
        setContainerTypeName,
        task,
        words: auditWords,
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
        sites: sites.data,
        researchTypes: researchTypes.data,
        setSiteName,
        setResearchTypeName,
        setWorkOrderCoded,
        setWorkOrderIncoming,
        setContainerNumber,
    });

    const [highlightWord, setHighlightWord] = useState<number | null>(null);
    const [selectedCodes, setSelectedCodes] = useState<Set<string>>(new Set());
    const toggleSelect = (code: string) => setSelectedCodes((prev) => { const n = new Set(prev); if (n.has(code)) n.delete(code); else n.add(code); return n; });
    const toggleAllSamples = () => setSelectedCodes((prev) => { const vis = rangesByWell.flatMap(([, rs]) => rs.flatMap((r) => r.allSeqs.map((s) => `${r.prefix}${r.middle}${String(s).padStart(r.sequenceDigits, "0")}`))); const all = vis.length > 0 && vis.every((c) => prev.has(c)); return all ? new Set() : new Set(vis); });
    const clearSelection = () => setSelectedCodes(new Set());
    const [editingCode, setEditingCode] = useState<string | null>(null);
    const editTarget = useMemo(() => {
        if (!editingCode) return null;
        for (const r of ranges) for (const s of r.allSeqs) {
            if (r.prefix + r.middle + String(s).padStart(r.sequenceDigits, "0") === editingCode) return { r, seq: s };
        }
        return null;
    }, [ranges, editingCode]);
    const openSampleEdit = (r: RangeEntry, seq: number) => {
        setEditingRange(r);
        setEditingCode(r.prefix + r.middle + String(seq).padStart(r.sequenceDigits, "0"));
    };
    const handleRenameSample = (code: string): string | null => {
        if (!editingRange || !editTarget) return "Проба не выбрана.";
        const old = editingCode ?? "";
        const err = renameSample(editingRange.id, editTarget.seq, code);
        if (!err) {
            setEditingCode(code);
            const idx = wordIndexByNumber(old);
            if (idx != null) tokenEdits.commitEdit(idx, code);
        }
        return err;
    };
    const samplesPrefilled = useRef(false);
    useEffect(() => {
        if (hadStored) return;
        if (samplesPrefilled.current) return;
        const ex = task?.raw_ocr_data?.extracted;
        if (!ex || photoWords.length === 0 || zoneDrawing.zones.length === 0) return;
        if (validPrefixes.length === 0 || laboratoryPrefixes.length === 0) return;
        samplesPrefilled.current = true;
        const res = analyzeSamples(auditWords, [], validPrefixes, {
            zones: zoneDrawing.zones,
            scalars: [ex.work_order_coded, ex.work_order_incoming, ex.container_number],
        }, []);
        const { rows, errors } = buildListPrefill(res, auditWords, {
            laboratoryPrefixes,
            siteMatchPatterns,
            hasIncomingWorkOrder: (ex.work_order_incoming ?? "").trim() !== "",
        });
        setRanges(rows);
        setParseErrors(errors);
    }, [task, auditWords, zoneDrawing.zones, validPrefixes, laboratoryPrefixes, siteMatchPatterns, setRanges, setParseErrors, hadStored]);

    const siteId = useMemo(() => {
        if (!siteName) return null;
        const clean = siteName.split(" — ")[0].trim();
        const s = sites.data?.find(
            (x) => x.name === siteName || x.code === siteName || x.name === clean || x.code === clean,
        );
        return s?.id ?? null;
    }, [sites.data, siteName]);

    const researchTypeId = useMemo(() => {
        if (!researchTypeName) return null;
        const clean = researchTypeName.split(" — ")[0].trim();
        const rt = researchTypes.data?.find((x) => x.code === clean || x.name === clean);
        return rt?.id ?? null;
    }, [researchTypes.data, researchTypeName]);

    const containerTypeId = useMemo(() => {
        if (!containerTypeName) return null;
        const ct = containerTypes.data?.find((x) => x.name === containerTypeName);
        return ct?.id ?? null;
    }, [containerTypes.data, containerTypeName]);

    const suggestions = useSuggestions(
        {
            site: siteId ?? undefined,
            research_type: researchTypeId
                ? researchTypes.data?.find((r) => r.id === researchTypeId)?.code
                : undefined,
        },
        siteId !== null || researchTypeId !== null,
    );

    const baseSampleOptions = useSampleBaseOptions(suggestions.data?.samples, ranges);

    // 6e-2-web-7-web: контекст аудита — зоны разметки и скаляры шапки.
    const auditCtx = useMemo(
        () => ({
            zones: zoneDrawing.zones,
            scalars: [workOrderCoded, workOrderIncoming, containerNumber],
        }),
        [zoneDrawing.zones, workOrderCoded, workOrderIncoming, containerNumber],
    );

    const audit = useMemo(
        () => auditSamples(auditWords, ranges, validPrefixes, auditCtx),
        [auditWords, ranges, validPrefixes, auditCtx],
    );
    const analyzer = useMemo(
        () => analyzeSamples(auditWords, ranges, validPrefixes, auditCtx, audit.anomalyIds),
        [auditWords, ranges, validPrefixes, auditCtx, audit.anomalyIds],
    );
    const adapt = useMemo(() => adaptAnalyzer(analyzer, auditWords), [analyzer, auditWords]);

    // confirm-free-2: предпросмотр цвета — тот же анализатор на словах с черновиком.
    // Питает только grades/errorReasons фото; список, готовность и подсказки не трогаем.
    const draftWords = useMemo(() => {
        if (!draft || draft.text.trim() === "") return null;
        const m = new Map(tokenEdits.edits);
        m.set(draft.index, draft.text);
        return applyWordEdits(photoWords, m);
    }, [draft, tokenEdits.edits, photoWords]);
    const draftAudit = useMemo(
        () => (draftWords ? auditSamples(draftWords, ranges, validPrefixes, auditCtx) : null),
        [draftWords, ranges, validPrefixes, auditCtx],
    );
    const draftAnalyzer = useMemo(
        () => (draftWords && draftAudit
            ? analyzeSamples(draftWords, ranges, validPrefixes, auditCtx, draftAudit.anomalyIds)
            : null),
        [draftWords, draftAudit, ranges, validPrefixes, auditCtx],
    );
    const wordIndexByNumber = (num: string) =>
        analyzer.entries.find((e) => e.number === num)?.index ?? null;
    const toggleHighlightWord = (idx: number | null) =>
        setHighlightWord((prev) => (prev === idx ? null : idx));
    const rangeIdByNumber = (num: string) =>
        ranges.find((r) => (numbersByRange.get(r.id) ?? []).includes(normalizeToken(num)))?.id ?? null;
    const focusBoth = (rangeId: string | null, number: string | null) => {
        if (rangeId) sampleHints.focusRange(rangeId);
        const num = number ?? (rangeId ? (numbersByRange.get(rangeId) ?? [])[0] ?? null : null);
        const idx = num ? wordIndexByNumber(num) : null;
        if (num !== null && idx !== null) sampleHints.focusWord(idx, num);
        setHighlightWord(idx);
        setActiveField("sample");
        setTab("samples");
        if (rangeId) {
            const rid = rangeId;
            window.setTimeout(() => {
                rowRefs.current.get(rid)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
            }, 60);
        }
    };
    const handleMissingHighlight = (num: string) => focusBoth(rangeIdByNumber(num), num);
    const handleMergedClick = (index: number) => {
        setHighlightWord(index);
        setActiveField("sample");
        setTab("samples");
    };
    const handleHintView = (rangeId: string) => {
        sampleHints.focusRange(rangeId);
        const h = sampleHints.hints.find((x) => x.rangeId === rangeId);
        toggleHighlightWord(h ? wordIndexByNumber(h.candidate) : null);
    };

    const anomalySet = useMemo(() => new Set(audit.anomalyIds), [audit]);
    const notOnPhotoSet = useMemo(() => new Set(adapt.notOnPhotoIds), [adapt]);
    const duplicateSet = useMemo(() => new Set(audit.duplicateIds), [audit]);
    const sampleNumbers = useMemo(() => rangeNumberSet(ranges), [ranges]);

    const sampleOrder = useMemo(
        () => new Map([
            ...analyzer.entries.map((e) => [e.index, e.order] as [number, number]),
            ...analyzer.merged.map((m) => [m.index, m.badge] as [number, number]),
        ]),
        [analyzer],
    );
    const orderByCode = useMemo(
        () => new Map(analyzer.entries.map((e) => [e.number, e.order] as [string, number])),
        [analyzer],
    );
    const links = adapt.links;
    const linksByRange = useMemo(() => {
        const m = new Map<string, SampleWordLink[]>();
        for (const l of links) {
            if (!l.rangeId) continue;
            const arr = m.get(l.rangeId);
            if (arr) arr.push(l);
            else m.set(l.rangeId, [l]);
        }
        return m;
    }, [links]);
    const reasonsByRange = useMemo(() => {
        const m = new Map<string, string[]>();
        for (const [rid, ls] of linksByRange) {
            m.set(rid, ls.flatMap((l) => analyzer.errorReasons.get(l.index) ?? []));
        }
        return m;
    }, [linksByRange, analyzer]);
    const checkNumbers = useMemo(
        () => [...new Set([...analyzer.entries.map((e) => e.number), ...ranges.flatMap((r) => rangeNumbers(r))])],
        [analyzer, ranges],
    );
    const existingQuery = useCheckExisting({
        numbers: checkNumbers,
        research_type: researchTypeId ?? undefined,
        work_order: workOrderCoded.trim() || undefined,
    });
    const existingIds = useMemo(
        () => existingRangeIds(ranges, existingNumberSet(existingQuery.data ?? [])),
        [ranges, existingQuery.data],
    );
    const existingNumbersList = useMemo(
        () => existingNumbers(checkNumbers, existingNumberSet(existingQuery.data ?? [])),
        [checkNumbers, existingQuery.data],
    );
    const numbersByRange = useMemo(() => {
        const m = new Map<string, string[]>();
        for (const r of ranges) {
            m.set(r.id, rangeNumbers(r).map((n) => normalizeToken(n)));
        }
        return m;
    }, [ranges]);

    const panelAudit = useMemo(
        () => ({ ...audit, missing: adapt.missing, notOnPhotoIds: adapt.notOnPhotoIds, photoSamples: adapt.photoSamples }),
        [audit, adapt],
    );
    const sampleHints = useSampleHints({
        ranges,
        setRanges,
        missing: adapt.missing,
        validPrefixes,
        photoSampleCount: analyzer.counts.photo,
        anomalyIds: audit.anomalyIds,
        links,
        words: auditWords,
        setActiveSample,
        setActiveField,
        laboratoryPrefixes,
        siteMatchPatterns,
        workOrderIncoming,
    });

    const readiness = useMemo(
        () => checkReadiness({
            siteName,
            researchTypeName,
            workOrderCoded,
            containerTypeName,
            containerNumber,
            photoContainerNumber: resolvePhotoContainerNumber(task?.raw_ocr_data?.extracted?.container_number ?? null, zoneDrawing.rereadValues.container_number),
            rangesCount: ranges.length,
            missingCount: adapt.missing.length,
            anomalyCount: audit.anomalyIds.length,
            duplicateCount: audit.duplicateNumbers.length,
            notOnPhotoCount: adapt.notOnPhotoIds.length,
        }),
        [siteName, researchTypeName, workOrderCoded, containerTypeName,
            task, containerNumber, ranges.length, audit, zoneDrawing.rereadValues],
    );
    const issuesByKey = useMemo(() => readinessByKey(readiness), [readiness]);

    const headerProblems = HEADER_KEYS.filter(
        (k) => issuesByKey[k] && !issuesByKey[k].ok,
    ).length;
    const sampleProblems =
        audit.duplicateNumbers.length +
        adapt.missing.length +
        adapt.notOnPhotoIds.length +
        audit.anomalyIds.length +
        (ranges.length === 0 ? 1 : 0);

    const focusSampleFromPhoto = (link: SampleWordLink) => {
        // Один источник выбора: тот же путь, что клик по строке списка.
        setActiveSample(link.number);
        focusBoth(link.rangeId ?? null, link.number);
    };

    const focusSampleFromRow = (rangeId: string) => focusBoth(rangeId, null);

    const handleBboxClick = (type: string) => {
        sampleHints.clearFocus();
        setActiveField(type);
        setTab(type === "sample" ? "samples" : "header");
    };

    if (isLoading) {
        return (
            <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}>
                <CircularProgress />
            </Box>
        );
    }
    if (error || !task) {
        return (
            <Alert severity="error" sx={{ m: 2 }}>
                Не удалось загрузить задачу{error ? `: ${String(error)}` : "."}
            </Alert>
        );
    }
    if (task.status === "DONE" && submitOk === null) {
        return <Alert severity="info" sx={{ m: 2 }}>Задача уже подтверждена.</Alert>;
    }
    if (task.status === "ERROR") {
        return (
            <Alert severity="error" sx={{ m: 2 }}>
                OCR упал: {task.error_message || "нет сообщения"}
            </Alert>
        );
    }

    const onSubmit = () => {
        setSubmitError(null);
        setSubmitOk(null);
        if (ranges.length === 0) {
            setSubmitError("Добавь хотя бы одну группу проб.");
            return;
        }
        if (containerTypeId === null) {
            setSubmitError("Тип тары не найден — выбери из списка.");
            return;
        }
        if (containerNumber.trim() === "") {
            setSubmitError("Номер тары обязателен.");
            return;
        }
        if (researchTypeId === null) {
            setSubmitError("Тип исследования не найден — выбери из списка.");
            return;
        }
        if (workOrderCoded.trim() === "") {
            setSubmitError("Н/З (текущий) обязателен.");
            return;
        }
        const sampleGroups = buildSampleGroups(ranges, workOrderIncoming.trim() !== "");
        if (sampleGroups.length === 0) {
            setSubmitError("Все пробы пропущены — оставь хотя бы одну.");
            return;
        }
        const payload: OcrApprovePayload = {
            container_number: containerNumber.trim(),
            container_type_id: containerTypeId,
            work_order_coded: workOrderCoded.trim(),
            work_order_incoming: workOrderIncoming.trim(),
            research_type_id: researchTypeId,
            site_id: siteId,
            sample_groups: sampleGroups,
        };
        approve.mutate(payload, {
            onSuccess: (res) => {
                setApprovedContainerId(res.container_id);
                tokenEdits.forgetPersisted();
                setSubmitOk(
                    `Создана тара #${res.container_id}, проб: ${res.samples_created}.` +
                    (res.batch_completed ? " Батч закрыт." : ""),
                );
            },
            onError: (e) => {
                setSubmitError(
                    (e as { response?: { data?: { error?: string } } })
                        ?.response?.data?.error ?? String(e),
                );
            },
        });
    };

    const focusField = (name: string) => { sampleHints.clearFocus(); setActiveField(name); };
    const blurField = () => setActiveField(null);

    return (
        <Box sx={{ p: 2, height: "100%", overflow: "auto" }}>
            <Typography variant="h5" gutterBottom>
                Проверка OCR — задача #{task.id} ({task.status})
            </Typography>
            <FormControlLabel
                sx={{ mb: 1 }}
                control={
                    <Switch
                        size="small"
                        checked={showZones}
                        onChange={(e) => setShowZones(e.target.checked)}
                    />
                }
                label="Показывать зоны на фото"
            />
            <Box
                sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                    gap: 2,
                    alignItems: "start",
                }}
            >
                <Box
                    sx={{
                        position: { md: "sticky" },
                        top: { md: 8 },
                        alignSelf: "start",
                        maxHeight: { md: "calc(100vh - 110px)" },
                        overflow: { md: "auto" },
                    }}
                >
                    <ImageWithBboxes
                        task={task}
                        activeField={activeField}
                        activeSample={activeSample}
                        showZones={showZones}
                        sampleNumbers={sampleNumbers}
                        validPrefixes={validPrefixes}
                        links={links}
                        sampleOrder={sampleOrder}
                        wordRefs={wordRefs}
                        edits={tokenEdits.edits}
                        activeWordIndex={highlightWord ?? sampleHints.activeWordIndex}
                        grades={draftAnalyzer?.grades ?? analyzer.grades}
                        errorReasons={draftAnalyzer?.errorReasons ?? analyzer.errorReasons}
                        onDraftChange={setDraft}
                        onEditWord={tokenEdits.commitEdit}
                        onBboxClick={handleBboxClick}
                        onSampleClick={focusSampleFromPhoto}
                        onBackgroundClick={() => { clearSelection(); setActiveSample(null); setHighlightWord(null); sampleHints.clearFocus(); setActiveField(null); }}
                        selectedCodes={selectedCodes}
                        onSampleToggleSelect={(link) => toggleSelect(link.number)}
                        drawing={zoneDrawing}
                    />
                </Box>
                <Paper sx={{ p: 2 }}>
                    <ReviewTabs
                        value={tab}
                        onChange={setTab}
                        rangesCount={ranges.length}
                        headerProblems={headerProblems}
                        sampleProblems={sampleProblems}
                        hasDuplicates={audit.duplicateNumbers.length > 0}
                    />

                    <Stack spacing={2}>
                        {tokenEdits.notice && (
                            <Alert
                                severity="success"
                                action={
                                    <Button
                                        size="small"
                                        color="inherit"
                                        onClick={tokenEdits.undoAutoAdd}
                                    >
                                        Отменить
                                    </Button>
                                }
                            >
                                {tokenEdits.notice}
                            </Alert>
                        )}

                        <TokenEditsPanel
                            edits={tokenEdits.editList}
                            onRevert={tokenEdits.revertEdit}
                            verdicts={tokenEdits.verdicts}
                        />

                        {tab === "header" ? (
                            <ContainerHeaderFields
                                siteName={siteName}
                                onSiteNameChange={setSiteName}
                                researchTypeName={researchTypeName}
                                onResearchTypeNameChange={setResearchTypeName}
                                workOrderCoded={workOrderCoded}
                                onWorkOrderCodedChange={setWorkOrderCoded}
                                workOrderIncoming={workOrderIncoming}
                                onWorkOrderIncomingChange={setWorkOrderIncoming}
                                containerTypeName={containerTypeName}
                                onContainerTypeNameChange={setContainerTypeName}
                                containerNumber={containerNumber}
                                onContainerNumberChange={setContainerNumber}
                                siteOptions={(sites.data ?? []).map((s) => `${s.code} — ${s.name}`)}
                                sitesLoading={sites.isLoading}
                                researchTypeOptions={(researchTypes.data ?? []).map((r) => `${r.code} — ${r.name}`)}
                                researchTypesLoading={researchTypes.isLoading}
                                containerTypeOptions={(containerTypes.data ?? []).map((c) => c.name)}
                                containerTypesLoading={containerTypes.isLoading}
                                workOrderOptions={suggestions.data?.work_orders ?? []}
                                workOrderIncomingOptions={suggestions.data?.work_orders_incoming ?? []}
                                suggestionsLoading={suggestions.isFetching}
                                siteId={siteId}
                                researchTypeId={researchTypeId}
                                activeField={activeField}
                                issues={issuesByKey}
                                onFocusField={focusField}
                                onBlurField={blurField}
                                verdicts={zoneVerdicts}
                            />
                        ) : (
                            <SamplesPanel
                                orderByCode={orderByCode}
                                rangesCount={ranges.length}
                                audit={panelAudit}
                                merged={analyzer.merged}
                                parseErrors={ranges.filter((r) => !r.prefix).map((r) => r.rawInput)}
                                rangeInput={rangeInput}
                                onRangeInputChange={(v) => {
                                    setRangeInput(v);
                                    setRangeInputError(null);
                                }}
                                rangeInputError={rangeInputError}
                                baseSampleOptions={baseSampleOptions}
                                suggestionsLoading={suggestions.isFetching}
                                hasSessionCell={hasSessionCell}
                                badgeByCode={manualBadgeMap(ranges, orderByCode ?? new Map<string, number>())}
                                parseOptions={{ laboratoryPrefixes, siteMatchPatterns, hasIncomingWorkOrder: workOrderIncoming.trim() !== "" }}
                                onAddRange={handleAddRange}
                                onRemoveSeq={removeSeq}
                                onBulkStatus={bulkStatus}
                                selectedCodes={selectedCodes}
                                onToggleSelect={toggleSelect}
                                onToggleAll={toggleAllSamples}
                                onClearSelection={clearSelection}
                                onBulkRemove={bulkRemove}
                                reasonsByRange={reasonsByRange}
                                onFocusInput={() => focusField("sample")}
                                onBlurInput={blurField}
                                rangesByWell={sortRangeGroups(rangesByWell, sortKey, orderByCode, numbersByRange, sortDir)}
                                sortKey={sortKey}
                                sortDir={sortDir}
                                onSort={toggleSort}
                                anomalySet={anomalySet}
                                notOnPhotoSet={notOnPhotoSet}
                                duplicateSet={duplicateSet}
                                linksByRange={linksByRange}
                                numbersByRange={numbersByRange}
                                existingIds={existingIds}
                                existingNumbers={existingNumbersList}
                                activeSample={activeSample}
                                rowRefs={rowRefs}
                                onRowClick={focusSampleFromRow}
                                onEdit={openSampleEdit}
                                anomalies={sampleHints.anomalies}
                                hints={sampleHints.hints}
                                onAnomalyClick={(id) => focusBoth(id, null)}
                                onHintView={handleHintView}
                                onHintFix={sampleHints.fixHint}
                                prefixIssues={sampleHints.prefixIssues}
                                countMismatch={sampleHints.countMismatch}
                                onPrefixClick={(id) => focusBoth(id, null)}
                                onMergedClick={handleMergedClick}
                                onMissingHighlight={handleMissingHighlight}
                            />
                        )}

                        <ReadinessPanel readiness={readiness} />

                        {submitError && <Alert severity="error">{submitError}</Alert>}
                        {submitOk && <Alert severity="success">{submitOk}</Alert>}

                        <Stack direction="row" spacing={2}>
                            <Button
                                variant="contained"
                                color={readiness.ready ? "success" : "primary"}
                                onClick={onSubmit}
                                disabled={
                                    approve.isPending ||
                                    submitOk !== null ||
                                    readiness.blockers > 0
                                }
                            >
                                {approve.isPending ? "Сохраняем…" : submitOk ? "Подтверждено" : "Подтвердить"}
                            </Button>
                            {approvedContainerId !== null && (
                                <Button
                                    variant="outlined"
                                    onClick={() =>
                                        navigate(`/containers?open=${approvedContainerId}`)
                                    }
                                >
                                    Открыть тару
                                </Button>
                            )}
                            <Button onClick={() => navigate(-1)}>Отмена</Button>
                        </Stack>
                    </Stack>
                </Paper>
            </Box>

            <RangeEditDialog
                open={editingRange !== null}
                initialRaw={editingRange?.rawInput ?? ""}
                initialSkipped={editingRange?.skippedSeqs.join(" ") ?? ""}
                initialSelected={editingRange?.selectedSeqs.join(" ") ?? ""}
                onClose={() => { setEditingRange(null); setEditingCode(null); }}
                onSave={handleRangeSave}
                sampleCode={editingCode ?? ""}
                sampleStatus={editTarget ? sampleStatusOf(editTarget.r, editTarget.seq, hasSessionCell) : "awaiting"}
                onRenameSample={handleRenameSample}
                onSampleStatus={(s) => { if (editTarget) setStatus(editTarget.r.id, editTarget.seq, s); }}
            />
        </Box>
    );
}