/**
 * Диалог создания тары-заготовки в ячейке (2f-12b) или на месте+ярусе пола
 * (zones-stack-interact, floor-режим). Только создаёт пустую тару;
 * заполнение пробами делегируется в FillContainerDialog.
 * 2f-15: «Предпросмотр» — макет этикетки (LocalPreviewDialog, QR-плейсхолдер).
 * zones-stack-interact заход 4: подсказки Н/З + корректные draft-ключи пола.
 */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Alert,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    InputLabel,
    MenuItem,
    Select,
    Stack,
    Typography,
} from "@mui/material";

import {
    useBulkCreateContainers,
    useContainerTypes,
    useResearchTypes,
    useSites,
    type Cell,
    type Container,
} from "../api";
import { useSuggestions } from "../api/suggestions";
import { useCreateFloorContainer } from "../api/zones";
import { buildFloorContainerPayload } from "../utils/zoneScheme";
import LocalPreviewDialog from "./LocalPreviewDialog";
import SmartAutocomplete from "./SmartAutocomplete";

interface CreateInCellDialogProps {
    open: boolean;
    cell: Cell | null;
    floorPlaceId?: number | null;
    floorLevel?: number | null;
    placeLabel?: string;
    onClose: () => void;
    onSuccess: (container: Container) => void;
}

export default function CreateInCellDialog({
    open,
    cell,
    floorPlaceId = null,
    floorLevel = null,
    placeLabel,
    onClose,
    onSuccess,
}: CreateInCellDialogProps) {
    const navigate = useNavigate();
    const [containerTypeId, setContainerTypeId] = useState<string>("");
    const [siteId, setSiteId] = useState<string>("");
    const [workOrderCoded, setWorkOrderCoded] = useState("");
    const [workOrderIncoming, setWorkOrderIncoming] = useState("");
    const [researchTypeId, setResearchTypeId] = useState<string>("");
    const [error, setError] = useState<string | null>(null);
    const [previewOpen, setPreviewOpen] = useState(false);

    const containerTypes = useContainerTypes();
    const sites = useSites();
    const researchTypes = useResearchTypes();
    const createMutation = useBulkCreateContainers();
    const createFloor = useCreateFloorContainer();

    const selectedRtCode = researchTypes.data?.find(
        (rt) => String(rt.id) === researchTypeId,
    )?.code;
    const suggestions = useSuggestions(
        {
            site: siteId !== "" ? Number(siteId) : undefined,
            research_type: selectedRtCode,
        },
        siteId !== "",
    );

    const isFloor = floorPlaceId !== null && floorLevel !== null;
    const busy = createMutation.isPending || createFloor.isPending;

    function handleClose() {
        if (busy) return;
        setError(null);
        onClose();
    }

    function reset() {
        setContainerTypeId("");
        setSiteId("");
        setWorkOrderCoded("");
        setWorkOrderIncoming("");
        setResearchTypeId("");
    }

    async function handleSubmit() {
        setError(null);
        if (!containerTypeId) {
            setError("Выберите тип тары.");
            return;
        }
        try {
            if (isFloor) {
                const created = await createFloor.mutateAsync(
                    buildFloorContainerPayload({
                        containerTypeId,
                        siteId,
                        researchTypeId,
                        workOrderCoded,
                        placeId: floorPlaceId as number,
                        level: floorLevel as number,
                    }),
                );
                onSuccess(created as Container);
                onClose();
                reset();
                return;
            }
            const result = await createMutation.mutateAsync({
                containers: [{ container_type_id: Number(containerTypeId) }],
                draft_site_id: siteId === "" ? null : Number(siteId),
                draft_research_type_id: researchTypeId === "" ? null : Number(researchTypeId),
                draft_work_order_coded: workOrderCoded.trim(),
                draft_work_order_incoming: workOrderIncoming.trim(),
            });
            onSuccess(result.created_containers[0]);
            onClose();
            reset();
        } catch (err) {
            const anyErr = err as { response?: { data?: { error?: string; detail?: string } } };
            setError(anyErr?.response?.data?.error ?? anyErr?.response?.data?.detail ?? "Не удалось создать тару.");
        }
    }

    if (!open) return null;

    const previewSiteName = sites.data?.find((s) => String(s.id) === siteId)?.name ?? null;
    const previewResearchTypeName =
        researchTypes.data?.find((rt) => String(rt.id) === researchTypeId)?.name ?? null;
    const addressLabel = isFloor
        ? `Место ${placeLabel ?? floorPlaceId}, ярус ${floorLevel}`
        : cell?.full_address ?? "";

    return (
        <>
            <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
                <DialogTitle>Создать тару (шаг 1 из 2)</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {isFloor ? "Пол: " : "Ячейка: "} <b>{addressLabel}</b>
                    </Typography>
                    {!isFloor && cell && (
                        <Button variant="outlined" size="small" sx={{ mb: 2 }} onClick={() => navigate("/ocr/session?cellId=" + cell.id + "&cellLabel=" + encodeURIComponent(cell.full_address ?? ("Ячейка " + cell.id)))}>
                            OCR: создать по фото
                        </Button>
                    )}
                    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                    <Stack spacing={2}>
                        <FormControl fullWidth size="small" required>
                            <InputLabel>Тип тары</InputLabel>
                            <Select
                                label="Тип тары"
                                value={containerTypeId}
                                onChange={(e) => setContainerTypeId(e.target.value)}
                            >
                                {(containerTypes.data ?? []).map((t) => (
                                    <MenuItem key={t.id} value={String(t.id)}>
                                        {t.name} {t.laboratory_name ? `(${t.laboratory_name})` : ""}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                        <Stack direction="row" spacing={2}>
                            <FormControl fullWidth size="small">
                                <InputLabel>Участок</InputLabel>
                                <Select
                                    label="Участок"
                                    value={siteId}
                                    onChange={(e) => setSiteId(e.target.value)}
                                >
                                    <MenuItem value="">— не указан —</MenuItem>
                                    {(sites.data ?? []).map((s) => (
                                        <MenuItem key={s.id} value={String(s.id)}>{s.name}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <FormControl fullWidth size="small">
                                <InputLabel>Тип исследования</InputLabel>
                                <Select
                                    label="Тип исследования"
                                    value={researchTypeId}
                                    onChange={(e) => setResearchTypeId(e.target.value)}
                                >
                                    <MenuItem value="">— не указан —</MenuItem>
                                    {(researchTypes.data ?? []).map((rt) => (
                                        <MenuItem key={rt.id} value={String(rt.id)}>
                                            {rt.code} — {rt.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Stack>
                        <SmartAutocomplete
                            label="Н/З (текущий)"
                            value={workOrderCoded}
                            onChange={setWorkOrderCoded}
                            options={suggestions.data?.work_orders ?? []}
                            loading={suggestions.isLoading}
                            helperText="Например: Sev00544"
                        />
                        <SmartAutocomplete
                            label="Н/З (входящий)"
                            value={workOrderIncoming}
                            onChange={setWorkOrderIncoming}
                            options={suggestions.data?.work_orders ?? []}
                            loading={suggestions.isLoading}
                            helperText="Например: 02-Тест001"
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleClose} disabled={busy}>Отмена</Button>
                    <Button onClick={() => setPreviewOpen(true)} disabled={busy}>
                        Предпросмотр
                    </Button>
                    <Button onClick={() => void handleSubmit()} variant="contained" disabled={busy}>
                        {busy ? "Создаём..." : "Далее (к пробам)"}
                    </Button>
                </DialogActions>
            </Dialog>
            <LocalPreviewDialog
                open={previewOpen}
                previewData={{
                    site_name: previewSiteName,
                    work_order_coded: workOrderCoded,
                    work_order_incoming: workOrderIncoming,
                    research_type_name: previewResearchTypeName,
                    container_number: null,
                    container_id: null,
                }}
                onClose={() => setPreviewOpen(false)}
            />
        </>
    );
}