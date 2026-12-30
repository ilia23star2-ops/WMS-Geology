/**
 * print-batch-topology П2г: печать QR из Топологии.
 *
 * Кнопки печати дерева/карточек открывают этот диалог с целью:
 * - cells: конкретные ячейки (одна или выделенные);
 * - section: QR секции / все активные ячейки / по ярусам / точечно.
 * Режимы: новая партия QR_ONLY или существующий черновик QR_ONLY.
 * «Быстрый PDF» — прежняя прямая печать без партии.
 */
import { useEffect, useState } from "react";
import {
    Alert,
    Box,
    Button,
    Checkbox,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    FormControlLabel,
    FormLabel,
    InputLabel,
    MenuItem,
    Radio,
    RadioGroup,
    Select,
    Stack,
    Tooltip,
    Typography,
} from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";

import {
    apiClient,
    downloadCellQrPdf,
    downloadCellsBatchQrPdf,
    downloadSectionQrPdf,
    useCells,
    useCreatePrintBatch,
    usePrintBatches,
    useTiers,
    type AddTargetsPayload,
    type AddTargetsResult,
    type Cell,
    type PaginatedResponse,
    type QrBatchItem,
} from "../api";
import {
    activeCellIds,
    isPayloadEmpty,
    sectionPrintPayload,
    toggleId,
    type SectionPrintScope,
} from "../utils/printTargets";

export type TopologyPrintRequest =
    | { kind: "cells"; cellIds: number[]; label: string }
    | { kind: "section"; sectionId: number; sectionCode: string };

interface TopologyPrintDialogProps {
    request: TopologyPrintRequest | null;
    onClose: () => void;
    onSuccess: (message: string) => void;
}

const SCOPE_LABELS: Record<SectionPrintScope, string> = {
    section: "QR самой секции",
    all: "Все активные ячейки секции",
    tiers: "По ярусам — все ячейки выбранных ярусов",
    cells: "Выбрать ячейки по ярусам",
};

/** Сообщение из ответа DRF: {error} или первое поле валидации. */
function errorMessage(err: unknown): string {
    const data = (err as { response?: { data?: unknown } })?.response?.data;
    if (data && typeof data === "object") {
        const rec = data as Record<string, unknown>;
        if (typeof rec.error === "string") return rec.error;
        const first = Object.values(rec)[0];
        if (Array.isArray(first) && typeof first[0] === "string") return first[0];
        if (typeof first === "string") return first;
    }
    return "Не удалось добавить в партию печати.";
}

export default function TopologyPrintDialog({
    request,
    onClose,
    onSuccess,
}: TopologyPrintDialogProps) {
    const qc = useQueryClient();
    const [mode, setMode] = useState<"new" | "existing">("new");
    const [existingBatchId, setExistingBatchId] = useState<number | "">("");
    const [scope, setScope] = useState<SectionPrintScope>("all");
    const [tierIds, setTierIds] = useState<number[]>([]);
    const [pickTierId, setPickTierId] = useState<number | "">("");
    const [pickedCellIds, setPickedCellIds] = useState<number[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const sectionId = request?.kind === "section" ? request.sectionId : null;
    const tiers = useTiers(sectionId);
    const pickCells = useCells(
        scope === "cells" && pickTierId !== "" ? pickTierId : null,
    );
    const createMutation = useCreatePrintBatch();
    const drafts = usePrintBatches({ page: 1, status: "DRAFT" });
    const qrDrafts = (drafts.data?.results ?? []).filter(
        (b) => b.print_type === "QR_ONLY",
    );

    useEffect(() => {
        if (request) {
            setMode("new");
            setExistingBatchId("");
            setScope("all");
            setTierIds([]);
            setPickTierId("");
            setPickedCellIds([]);
            setError(null);
            setBusy(false);
        }
    }, [request]);

    const tierList = tiers.data ?? [];
    const pickTierCells = pickCells.data ?? [];
    const isSection = request?.kind === "section";
    const tiersBusy =
        isSection && scope !== "section" && scope !== "cells" && tiers.isLoading;

    const selectionReady =
        !isSection ||
        scope === "section" ||
        scope === "all" ||
        (scope === "tiers" && tierIds.length > 0) ||
        (scope === "cells" && pickedCellIds.length > 0);

    /** Ячейки области: точечные — как есть; ярусы/все — fetch + активные. */
    async function expandCells(): Promise<number[]> {
        if (!request || request.kind === "cells") {
            return request?.kind === "cells" ? request.cellIds : [];
        }
        if (scope === "cells") return pickedCellIds;
        const wanted =
            scope === "tiers"
                ? tierList.filter((t) => tierIds.includes(t.id))
                : tierList;
        const responses = await Promise.all(
            wanted.map((t) =>
                apiClient.get<PaginatedResponse<Cell>>("/storage/cells/", {
                    params: { tier_id: t.id },
                }),
            ),
        );
        return activeCellIds(responses.flatMap((r) => r.data.results));
    }

    async function buildPayload(): Promise<AddTargetsPayload> {
        if (!request) return {};
        if (request.kind === "cells") return { cell_ids: request.cellIds };
        if (scope === "section") {
            return sectionPrintPayload(request.sectionId, "section");
        }
        return sectionPrintPayload(request.sectionId, scope, await expandCells());
    }

    async function handleSubmit() {
        setError(null);
        setBusy(true);
        try {
            if (mode === "existing" && existingBatchId === "") {
                setError("Выберите существующую партию.");
                return;
            }
            const payload = await buildPayload();
            if (isPayloadEmpty(payload)) {
                setError("Нет активных ячеек в выбранной области.");
                return;
            }
            let batchId: number;
            let batchNumber: string;
            if (mode === "new") {
                const created = await createMutation.mutateAsync("QR_ONLY");
                batchId = created.id;
                batchNumber = created.batch_number;
            } else {
                batchId = Number(existingBatchId);
                batchNumber =
                    qrDrafts.find((b) => b.id === batchId)?.batch_number ??
                    `#${batchId}`;
            }
            const { data } = await apiClient.post<AddTargetsResult>(
                `/labels/print-batches/${batchId}/add-targets/`,
                payload,
            );
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
            void qc.invalidateQueries({ queryKey: ["print-batch", batchId] });
            onSuccess(
                `${batchNumber}: добавлено ${data.added}` +
                (data.skipped > 0 ? ` · уже в партии ${data.skipped}` : ""),
            );
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    /** Прежняя прямая печать без партии (кнопка «Быстрый PDF»). */
    async function handleQuickPdf() {
        setError(null);
        setBusy(true);
        try {
            if (!request) return;
            if (request.kind === "cells") {
                if (request.cellIds.length === 1) {
                    await downloadCellQrPdf(request.cellIds[0]);
                } else {
                    await downloadCellsBatchQrPdf(
                        request.cellIds.map((id): QrBatchItem => ({ type: "CELL", id })),
                    );
                }
            } else if (scope === "section") {
                await downloadSectionQrPdf(request.sectionId);
            } else {
                const ids = await expandCells();
                if (ids.length === 0) {
                    setError("Нет активных ячеек в выбранной области.");
                    return;
                }
                await downloadCellsBatchQrPdf(
                    ids.map((id): QrBatchItem => ({ type: "CELL", id })),
                );
            }
            onSuccess("PDF открыт.");
        } catch {
            setError("Не удалось сформировать PDF.");
        } finally {
            setBusy(false);
        }
    }

    const pending = busy || createMutation.isPending;
    const title = !request
        ? "Печать QR"
        : request.kind === "cells"
            ? `Печать QR · ${request.label}`
            : `Печать QR · Секция ${request.sectionCode}`;

    return (
        <Dialog open={request !== null} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle>{title}</DialogTitle>
            <DialogContent dividers>
                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                {isSection && (
                    <FormControl sx={{ mb: 2 }}>
                        <FormLabel>Что печатать у секции</FormLabel>
                        <RadioGroup
                            value={scope}
                            onChange={(e) => setScope(e.target.value as SectionPrintScope)}
                        >
                            {(Object.keys(SCOPE_LABELS) as SectionPrintScope[]).map((s) => (
                                <FormControlLabel
                                    key={s}
                                    value={s}
                                    control={<Radio size="small" />}
                                    label={SCOPE_LABELS[s]}
                                />
                            ))}
                        </RadioGroup>
                    </FormControl>
                )}

                {isSection && scope === "tiers" && (
                    <Box sx={{ mb: 2 }}>
                        {tiers.isLoading && <Typography>Загрузка ярусов…</Typography>}
                        {!tiers.isLoading && tierList.length === 0 && (
                            <Typography>В секции нет ярусов.</Typography>
                        )}
                        {tierList.map((t) => (
                            <FormControlLabel
                                key={t.id}
                                control={
                                    <Checkbox
                                        size="small"
                                        checked={tierIds.includes(t.id)}
                                        onChange={() => setTierIds(toggleId(tierIds, t.id))}
                                    />
                                }
                                label={`Ярус ${t.code} — все активные ячейки`}
                                sx={{ display: "block" }}
                            />
                        ))}
                    </Box>
                )}

                {isSection && scope === "cells" && (
                    <Box sx={{ mb: 2 }}>
                        <FormControl fullWidth size="small" sx={{ mb: 1 }}>
                            <InputLabel>Ярус</InputLabel>
                            <Select
                                label="Ярус"
                                value={pickTierId}
                                onChange={(e) => setPickTierId(e.target.value as number)}
                                disabled={tiers.isLoading}
                            >
                                {tierList.map((t) => (
                                    <MenuItem key={t.id} value={t.id}>
                                        Ярус {t.code}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        {pickTierId === "" && <Typography>Выберите ярус.</Typography>}
                        {pickTierId !== "" && pickCells.isLoading && (
                            <Typography>Загрузка ячеек…</Typography>
                        )}
                        {pickTierCells.map((c) => (
                            <Tooltip key={c.id} title={c.full_address} placement="right">
                                <span>
                                    <FormControlLabel
                                        control={
                                            <Checkbox
                                                size="small"
                                                checked={pickedCellIds.includes(c.id)}
                                                onChange={() =>
                                                    setPickedCellIds(toggleId(pickedCellIds, c.id))
                                                }
                                                disabled={!c.is_active}
                                            />
                                        }
                                        label={
                                            c.is_active
                                                ? `Ячейка ${c.code}`
                                                : `Ячейка ${c.code} · неактивна`
                                        }
                                    />
                                </span>
                            </Tooltip>
                        ))}
                        {pickTierCells.length > 0 && (
                            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                                <Button
                                    size="small"
                                    onClick={() =>
                                        setPickedCellIds(
                                            Array.from(
                                                new Set([
                                                    ...pickedCellIds,
                                                    ...activeCellIds(pickTierCells),
                                                ]),
                                            ),
                                        )
                                    }
                                >
                                    Все активные яруса
                                </Button>
                                <Typography variant="body2" color="text.secondary">
                                    Выбрано ячеек: {pickedCellIds.length}
                                </Typography>
                            </Stack>
                        )}
                    </Box>
                )}

                <FormControl sx={{ mb: 1 }}>
                    <FormLabel>Куда добавить</FormLabel>
                    <RadioGroup
                        value={mode}
                        onChange={(e) => setMode(e.target.value as "new" | "existing")}
                    >
                        <FormControlLabel
                            value="new"
                            control={<Radio size="small" />}
                            label="Новая партия (Только QR)"
                        />
                        <FormControlLabel
                            value="existing"
                            control={<Radio size="small" />}
                            label="Существующая (черновик, Только QR)"
                        />
                    </RadioGroup>
                </FormControl>

                {mode === "existing" && (
                    <FormControl fullWidth size="small">
                        <InputLabel>Партия</InputLabel>
                        <Select
                            label="Партия"
                            value={existingBatchId}
                            onChange={(e) => setExistingBatchId(e.target.value as number)}
                            disabled={drafts.isLoading}
                        >
                            {qrDrafts.length === 0 && (
                                <MenuItem value="" disabled>
                                    Нет черновиков «Только QR»
                                </MenuItem>
                            )}
                            {qrDrafts.map((b) => (
                                <MenuItem key={b.id} value={b.id}>
                                    {b.batch_number} — {b.name || "без названия"} ({b.total_items})
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                )}
            </DialogContent>
            <DialogActions>
                <Button
                    onClick={() => void handleQuickPdf()}
                    disabled={pending || !selectionReady || tiersBusy}
                >
                    Быстрый PDF (без партии)
                </Button>
                <Box sx={{ flex: 1 }} />
                <Button onClick={onClose} disabled={pending}>
                    Отмена
                </Button>
                <Button
                    onClick={() => void handleSubmit()}
                    variant="contained"
                    disabled={
                        pending ||
                        !selectionReady ||
                        tiersBusy ||
                        (mode === "existing" && existingBatchId === "")
                    }
                >
                    {pending
                        ? "Сохраняем..."
                        : mode === "new"
                            ? "Создать и добавить"
                            : "Добавить в партию"}
                </Button>
            </DialogActions>
        </Dialog>
    );
}