/**
 * Детали партии печати.
 *
 * print-batch-topology: цели топологии (ячейки/секции/зоны/ряды)
 * наравне с тарой; удаление любого элемента через remove-target.
 */
import { useState } from "react";
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Snackbar,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";
import DoneIcon from "@mui/icons-material/Done";
import CancelIcon from "@mui/icons-material/Cancel";
import EditIcon from "@mui/icons-material/Edit";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { useNavigate, useParams } from "react-router-dom";

import AddContainersDialog from "../components/AddContainersDialog";
import AddTargetsDialog from "../components/AddTargetsDialog";
import {
    PRINT_BATCH_STATUS_LABELS,
    PRINT_TYPE_LABELS,
    TARGET_TYPE_LABELS,
    downloadBatchPdf,
    useAddContainers,
    useCancelBatch,
    useDeletePrintBatch,
    useMarkPrinted,
    useMarkReady,
    usePrintBatch,
    useRemoveTarget,
    useUpdatePrintBatch,
    type PrintBatchItem,
    type PrintBatchStatus,
} from "../api";

const STATUS_COLORS: Record<
    PrintBatchStatus,
    "default" | "warning" | "success" | "error"
> = {
    DRAFT: "default",
    READY: "warning",
    PRINTED: "success",
    CANCELLED: "error",
};

export default function PrintBatchDetailPage() {
    const { id } = useParams<{ id: string }>();
    const batchId = id ? Number(id) : undefined;
    const navigate = useNavigate();

    const { data, isLoading, isError } = usePrintBatch(batchId);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [targetsOpen, setTargetsOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    // Для редактирования названия
    const [editNameOpen, setEditNameOpen] = useState(false);
    const [nameInput, setNameInput] = useState("");
    const updateNameMutation = useUpdatePrintBatch(batchId ?? 0);

    const addMutation = useAddContainers(batchId ?? 0);
    const removeTargetMutation = useRemoveTarget(batchId ?? 0);
    const markReadyMutation = useMarkReady(batchId ?? 0);
    const cancelMutation = useCancelBatch(batchId ?? 0);
    const markPrintedMutation = useMarkPrinted(batchId ?? 0);
    const deleteMutation = useDeletePrintBatch();

    async function handleDownload() {
        if (batchId === undefined) return;
        try {
            await downloadBatchPdf(batchId);
        } catch {
            setError("Не удалось скачать PDF.");
        }
    }

    async function handleMarkReady() {
        try {
            await markReadyMutation.mutateAsync();
        } catch {
            setError("Не удалось перевести партию в готовность.");
        }
    }

    async function handleCancel() {
        const ok = window.confirm(
            "Отменить эту партию? Это действие нельзя отменить (партия перейдёт в статус «Отменён»)."
        );
        if (!ok) return;
        try {
            await cancelMutation.mutateAsync();
        } catch {
            setError("Не удалось отменить партию.");
        }
    }

    async function handleDelete() {
        if (batchId === undefined) return;
        const ok = window.confirm(
            "Удалить эту партию? Действие необратимо (тары внутри останутся в системе)."
        );
        if (!ok) return;
        try {
            await deleteMutation.mutateAsync(batchId);
            navigate("/print");
        } catch {
            setError("Не удалось удалить партию.");
        }
    }

    async function handleMarkPrinted() {
        try {
            await markPrintedMutation.mutateAsync();
        } catch {
            setError("Не удалось отметить партию как напечатанную.");
        }
    }

    // print-batch-topology: удаление любого элемента по item_id.
    async function handleRemove(itemId: number) {
        try {
            await removeTargetMutation.mutateAsync(itemId);
        } catch {
            setError("Не удалось убрать элемент из партии.");
        }
    }

    function openEditName() {
        if (!data) return;
        setNameInput(data.name);
        setEditNameOpen(true);
    }

    async function saveName() {
        try {
            await updateNameMutation.mutateAsync({ name: nameInput.trim() });
            setEditNameOpen(false);
        } catch {
            setError("Не удалось сохранить название.");
        }
    }

    if (isError) {
        return (
            <Box>
                <Typography color="error">Ошибка загрузки партии.</Typography>
                <Button onClick={() => navigate("/print")} sx={{ mt: 2 }}>
                    Назад
                </Button>
            </Box>
        );
    }

    if (isLoading || !data) {
        return <Typography>Загрузка...</Typography>;
    }

    const isDraft = data.status === "DRAFT";
    const isReady = data.status === "READY";
    const isPrinted = data.status === "PRINTED";
    const isCancelled = data.status === "CANCELLED";

    const isDeleting = deleteMutation.isPending;
    const isLabels = data.print_type === "LABELS";

    const itemColumns: GridColDef<PrintBatchItem>[] = [
        {
            field: "position",
            headerName: "№",
            width: 70,
        },
        {
            field: "target_type",
            headerName: "Тип",
            width: 110,
            renderCell: (params) => (
                <Chip
                    size="small"
                    label={TARGET_TYPE_LABELS[params.row.target_type] ?? params.row.target_type}
                    color={params.row.target_type === "CONTAINER" ? "default" : "info"}
                />
            ),
        },
        {
            field: "target_label",
            headerName: "Элемент",
            flex: 1,
            minWidth: 200,
        },
        ...(isDraft
            ? [
                {
                    field: "actions",
                    headerName: "",
                    width: 70,
                    sortable: false,
                    filterable: false,
                    disableColumnMenu: true,
                    renderCell: (params: { row: PrintBatchItem }) => (
                        <Tooltip title="Убрать из партии">
                            <IconButton
                                size="small"
                                onClick={() => void handleRemove(params.row.id)}
                                disabled={removeTargetMutation.isPending}
                            >
                                <DeleteIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    ),
                } as GridColDef<PrintBatchItem>,
            ]
            : []),
    ];

    return (
        <Box>
            <Button
                startIcon={<ArrowBackIcon />}
                onClick={() => navigate("/print")}
                sx={{ mb: 2 }}
            >
                К списку партий
            </Button>

            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2, flexWrap: "wrap" }}>
                <Typography variant="h2" component="h1">
                    {data.name || data.batch_number}
                </Typography>
                {data.name && (
                    <Typography variant="h4" color="text.secondary">
                        ({data.batch_number})
                    </Typography>
                )}

                <Tooltip title="Редактировать название">
                    <IconButton onClick={openEditName} size="small" color="primary">
                        <EditIcon />
                    </IconButton>
                </Tooltip>

                <Chip
                    label={PRINT_BATCH_STATUS_LABELS[data.status] ?? data.status}
                    color={STATUS_COLORS[data.status] ?? "default"}
                />
            </Box>

            <Card sx={{ mb: 2 }}>
                <CardContent>
                    <Stack spacing={1}>
                        <Typography variant="body1">
                            Тип печати: <b>{PRINT_TYPE_LABELS[data.print_type]}</b>
                        </Typography>
                        <Typography variant="body1">
                            Элементов в партии: <b>{data.total_items}</b>. Листов A4:{" "}
                            <b>{data.total_pages || "—"}</b>.
                        </Typography>
                        {data.created_by_username && (
                            <Typography variant="body1" color="text.secondary">
                                Создана: {data.created_by_username}
                            </Typography>
                        )}
                        {data.printed_at && data.printed_by_username && (
                            <Typography variant="body1" color="text.secondary">
                                Напечатана: {data.printed_by_username} (
                                {new Date(data.printed_at).toLocaleString("ru-RU")})
                            </Typography>
                        )}
                    </Stack>
                </CardContent>
            </Card>

            {isDraft && (
                <Stack direction="row" spacing={2} sx={{ mb: 2, flexWrap: "wrap", rowGap: 1 }}>
                    <Button
                        variant="contained"
                        startIcon={<AddIcon />}
                        onClick={() => setDialogOpen(true)}
                    >
                        Добавить тары
                    </Button>
                    <Tooltip title={isLabels ? "Топология печатается только в типе «Только QR»" : ""}>
                        <span>
                            <Button
                                variant="outlined"
                                startIcon={<AddIcon />}
                                disabled={isLabels}
                                onClick={() => setTargetsOpen(true)}
                            >
                                Добавить топологию
                            </Button>
                        </span>
                    </Tooltip>
                    <Button
                        variant="contained"
                        color="success"
                        startIcon={<DoneIcon />}
                        disabled={data.total_items === 0 || markReadyMutation.isPending}
                        onClick={() => void handleMarkReady()}
                    >
                        Перевести в «Готов к печати»
                    </Button>
                    <Button
                        variant="outlined"
                        color="error"
                        startIcon={<CancelIcon />}
                        disabled={cancelMutation.isPending || isDeleting}
                        onClick={() => void handleCancel()}
                    >
                        Отменить
                    </Button>
                    <Button
                        variant="outlined"
                        color="error"
                        startIcon={<DeleteIcon />}
                        disabled={isDeleting}
                        onClick={() => void handleDelete()}
                    >
                        Удалить
                    </Button>
                </Stack>
            )}

            {isReady && (
                <Stack direction="row" spacing={2} sx={{ mb: 2, flexWrap: "wrap", rowGap: 1 }}>
                    <Button
                        variant="contained"
                        startIcon={<DownloadIcon />}
                        onClick={() => void handleDownload()}
                    >
                        Скачать PDF
                    </Button>
                    <Button
                        variant="outlined"
                        startIcon={<DoneIcon />}
                        disabled={markPrintedMutation.isPending}
                        onClick={() => void handleMarkPrinted()}
                    >
                        Отметить как напечатанный
                    </Button>
                    <Button
                        variant="outlined"
                        color="error"
                        startIcon={<CancelIcon />}
                        disabled={cancelMutation.isPending}
                        onClick={() => void handleCancel()}
                    >
                        Отменить
                    </Button>
                </Stack>
            )}

            {isPrinted && (
                <Stack direction="row" spacing={2} sx={{ mb: 2, flexWrap: "wrap", rowGap: 1 }}>
                    <Button
                        variant="outlined"
                        startIcon={<DownloadIcon />}
                        onClick={() => void handleDownload()}
                    >
                        Скачать PDF повторно
                    </Button>
                </Stack>
            )}

            {isCancelled && (
                <Stack spacing={2} sx={{ mb: 2 }}>
                    <Alert severity="warning">
                        Партия отменена.
                    </Alert>
                    <Box>
                        <Button
                            variant="outlined"
                            color="error"
                            startIcon={<DeleteIcon />}
                            disabled={isDeleting}
                            onClick={() => void handleDelete()}
                        >
                            Удалить партию
                        </Button>
                    </Box>
                </Stack>
            )}

            <Card>
                <Box sx={{ height: 400, width: "100%" }}>
                    <DataGrid
                        rows={data.items}
                        columns={itemColumns}
                        getRowId={(row) => row.id}
                        disableRowSelectionOnClick
                        disableColumnFilter
                        disableColumnSelector
                        disableDensitySelector
                        hideFooter
                    />
                </Box>
            </Card>

            {batchId !== undefined && (
                <AddContainersDialog
                    open={dialogOpen}
                    excludedContainerIds={data.items.flatMap((it) => (it.container === null ? [] : [it.container]))}
                    onClose={() => setDialogOpen(false)}
                    onConfirm={async (ids, force) => {
                        await addMutation.mutateAsync({
                            containerIds: ids,
                            force: force
                        });
                    }}
                    isSubmitting={addMutation.isPending}
                />
            )}

            {batchId !== undefined && (
                <AddTargetsDialog
                    open={targetsOpen}
                    batchId={batchId}
                    onClose={() => setTargetsOpen(false)}
                    onSuccess={(result) =>
                        setSuccessMsg(
                            `Добавлено: ${result.added}` +
                            (result.skipped > 0 ? ` · уже в партии: ${result.skipped}` : ""),
                        )
                    }
                />
            )}

            <Dialog open={editNameOpen} onClose={() => setEditNameOpen(false)} maxWidth="sm" fullWidth>
                <DialogTitle>Название партии</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        margin="dense"
                        label="Название"
                        fullWidth
                        variant="outlined"
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="Например: Партия для лаборатории А"
                        sx={{ mt: 1 }}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setEditNameOpen(false)}>Отмена</Button>
                    <Button onClick={() => void saveName()} variant="contained" disabled={updateNameMutation.isPending}>
                        Сохранить
                    </Button>
                </DialogActions>
            </Dialog>

            {error && (
                <Snackbar
                    open
                    autoHideDuration={6000}
                    onClose={() => setError(null)}
                    message={error}
                />
            )}

            {successMsg && (
                <Snackbar
                    open
                    autoHideDuration={6000}
                    onClose={() => setSuccessMsg(null)}
                    message={successMsg}
                />
            )}
        </Box>
    );
}