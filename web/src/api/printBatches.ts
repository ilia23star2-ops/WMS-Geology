/**
 * API партий печати.
 */
import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import { apiClient } from "./client";
import type { PaginatedResponse } from "./types";

export type PrintType = "LABELS" | "QR_ONLY";
export type PrintBatchStatus = "DRAFT" | "READY" | "PRINTED" | "CANCELLED";

export const PRINT_TYPE_LABELS: Record<PrintType, string> = {
    LABELS: "Этикетки",
    QR_ONLY: "QR-сетка",
};

export const PRINT_BATCH_STATUS_LABELS: Record<PrintBatchStatus, string> = {
    DRAFT: "Черновик",
    READY: "Готов к печати",
    PRINTED: "Напечатан",
    CANCELLED: "Отменён",
};

// print-batch-topology: тип цели элемента партии.
export type PrintTargetType =
    | "CONTAINER"
    | "CELL"
    | "SECTION"
    | "ZONE"
    | "ZONE_ROW";

export const TARGET_TYPE_LABELS: Record<PrintTargetType, string> = {
    CONTAINER: "Тара",
    CELL: "Ячейка",
    SECTION: "Секция",
    ZONE: "Зона",
    ZONE_ROW: "Ряд",
};

export interface PrintBatchItem {
    id: number;
    // print-batch-topology: container = null у целей топологии.
    container: number | null;
    container_number: string | null;
    cell: number | null;
    section: number | null;
    zone: number | null;
    zone_row: number | null;
    target_type: PrintTargetType;
    target_label: string;
    position: number;
    created_at: string;
}

export interface PrintBatch {
    id: number;
    batch_number: string;
    name: string;
    print_type: PrintType;
    print_type_display: string;
    status: PrintBatchStatus;
    status_display: string;
    created_by: number | null;
    created_by_username: string | null;
    printed_by: number | null;
    printed_by_username: string | null;
    printed_at: string | null;
    total_items: number;
    total_pages: number;
    comment: string;
    items: PrintBatchItem[];
    created_at: string;
    updated_at: string;
}

// ------------------------------------------------------------
// Список
// ------------------------------------------------------------
export interface PrintBatchesListParams {
    page: number;
    status?: PrintBatchStatus;
}

export async function fetchPrintBatches(
    params: PrintBatchesListParams,
): Promise<PaginatedResponse<PrintBatch>> {
    const query: Record<string, string | number> = { page: params.page };
    if (params.status) query.status = params.status;

    const { data } = await apiClient.get<PaginatedResponse<PrintBatch>>(
        "/labels/print-batches/",
        { params: query },
    );
    return data;
}

export function usePrintBatches(params: PrintBatchesListParams) {
    return useQuery({
        queryKey: ["print-batches", params],
        queryFn: () => fetchPrintBatches(params),
        placeholderData: keepPreviousData,
        staleTime: 15_000,
    });
}

// ------------------------------------------------------------
// Детали
// ------------------------------------------------------------
export async function fetchPrintBatch(id: number): Promise<PrintBatch> {
    const { data } = await apiClient.get<PrintBatch>(
        `/labels/print-batches/${id}/`,
    );
    return data;
}

export function usePrintBatch(id: number | undefined) {
    return useQuery({
        queryKey: ["print-batch", id],
        queryFn: () => fetchPrintBatch(id as number),
        enabled: typeof id === "number" && !Number.isNaN(id),
        staleTime: 10_000,
    });
}

// ------------------------------------------------------------
// Мутации
// ------------------------------------------------------------
export function useCreatePrintBatch() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (printType: PrintType) => {
            const { data } = await apiClient.post<PrintBatch>(
                "/labels/print-batches/",
                { print_type: printType },
            );
            return data;
        },
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

export interface UpdatePrintBatchPayload {
    name?: string;
    comment?: string;
}

export async function updatePrintBatch(
    batchId: number,
    payload: UpdatePrintBatchPayload,
): Promise<PrintBatch> {
    const { data } = await apiClient.patch<PrintBatch>(
        `/labels/print-batches/${batchId}/`,
        payload,
    );
    return data;
}

export function useUpdatePrintBatch(batchId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (payload: UpdatePrintBatchPayload) =>
            updatePrintBatch(batchId, payload),
        onSuccess: (data) => {
            qc.setQueryData(["print-batch", batchId], data);
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

export function useAddContainers(batchId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async ({
            containerIds,
            force = false
        }: {
            containerIds: number[];
            force?: boolean;
        }) => {
            const { data } = await apiClient.post<PrintBatch>(
                `/labels/print-batches/${batchId}/add-containers/`,
                { container_ids: containerIds, force },
            );
            return data;
        },
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: ["print-batch", batchId] });
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

export function useRemoveContainer(batchId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (containerId: number) => {
            const { data } = await apiClient.post<PrintBatch>(
                `/labels/print-batches/${batchId}/remove-container/`,
                { container_id: containerId },
            );
            return data;
        },
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: ["print-batch", batchId] });
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

// ------------------------------------------------------------
// print-batch-topology: цели топологии
// ------------------------------------------------------------
export interface AddTargetsPayload {
    rack_ids?: number[];
    cell_ids?: number[];
    section_ids?: number[];
    zone_ids?: number[];
    zone_row_ids?: number[];
}

export interface AddTargetsResult extends PrintBatch {
    added: number;
    skipped: number;
}

export function useAddTargets(batchId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (payload: AddTargetsPayload) => {
            const { data } = await apiClient.post<AddTargetsResult>(
                `/labels/print-batches/${batchId}/add-targets/`,
                payload,
            );
            return data;
        },
        onSuccess: (data) => {
            qc.setQueryData(["print-batch", batchId], data);
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

export function useRemoveTarget(batchId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (itemId: number) => {
            const { data } = await apiClient.post<PrintBatch>(
                `/labels/print-batches/${batchId}/remove-target/`,
                { item_id: itemId },
            );
            return data;
        },
        onSuccess: (data) => {
            qc.setQueryData(["print-batch", batchId], data);
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

export function useMarkReady(batchId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async () => {
            const { data } = await apiClient.post<PrintBatch>(
                `/labels/print-batches/${batchId}/mark-ready/`,
            );
            return data;
        },
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: ["print-batch", batchId] });
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

export function useCancelBatch(batchId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async () => {
            const { data } = await apiClient.post<PrintBatch>(
                `/labels/print-batches/${batchId}/cancel/`,
            );
            return data;
        },
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: ["print-batch", batchId] });
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

export function useMarkPrinted(batchId: number) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async () => {
            const { data } = await apiClient.post<PrintBatch>(
                `/labels/print-batches/${batchId}/mark-printed/`,
            );
            return data;
        },
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: ["print-batch", batchId] });
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

export function useDeletePrintBatch() {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (batchId: number) => {
            await apiClient.delete(`/labels/print-batches/${batchId}/`);
        },
        onSuccess: (_void, batchId) => {
            qc.removeQueries({ queryKey: ["print-batch", batchId] });
            void qc.invalidateQueries({ queryKey: ["print-batches"] });
        },
    });
}

export async function downloadBatchPdf(batchId: number): Promise<void> {
    const { data } = await apiClient.get(
        `/labels/print-batches/${batchId}/pdf/`,
        { responseType: "blob" },
    );
    const blob = new Blob([data as BlobPart], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
}