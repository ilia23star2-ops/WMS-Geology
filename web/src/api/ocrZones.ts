/**
 * Сохранение разметки зон на фото (6e-2-web-5).
 * POST /ocr/tasks/{id}/zones/ — backend сохраняет zones и возвращает zones_count;
 * extracted он не пересчитывает, значения полей web берёт из utils/zoneExtract.
 *
 * П4 zone-reread-web: POST /ocr/tasks/{id}/reread-zone/ — перечтение одной зоны
 * (кроп + тёплый демон с подсказками) + чистые хелперы плашки и проводки в поля.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "./client";
import type { OcrZone } from "./ocr";

export interface OcrZonesResult {
    task_id: number;
    zones_count: number;
}

export interface OcrRereadResult {
    zone_type: string;
    text: string;
    value: string;
    confidence: number;
    error: string | null;
}

/** Плашка результата перечтения (чистая функция, тестируется). */
export function formatRereadNotice(label: string, r: OcrRereadResult): string {
    if (r.error) return `Зона «${label}»: ошибка — ${r.error}`;
    const conf = (r.confidence ?? 0).toFixed(2);
    const text = r.text ? r.text : "пусто";
    if (r.value) {
        return `Зона «${label}»: значение ${r.value} (текст OCR: ${text}, уверенность ${conf})`;
    }
    return `Зона «${label}»: значение не разобрано (текст OCR: ${text}, уверенность ${conf}) — впишите вручную`;
}

export interface RereadFieldPatch {
    field: "container_number" | "work_order_coded" | "work_order_incoming";
    value: string;
}

/** Куда подать значение перечтения (чистая функция, тестируется).
 *  Пробы/ТИ/участок не трогаем: они идут через «Применить к полям» и справочники. */
export function rereadFieldPatch(zoneType: string, r: OcrRereadResult): RereadFieldPatch | null {
    const value = (r.value || r.text || "").trim();
    if (!value || r.error) return null;
    if (
        zoneType === "container_number" ||
        zoneType === "work_order_coded" ||
        zoneType === "work_order_incoming"
    ) {
        return { field: zoneType, value };
    }
    return null;
}

export function useSaveOcrZones(taskId: number | null) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: async (zones: OcrZone[]) => {
            const { data } = await apiClient.post<OcrZonesResult>(
                `/ocr/tasks/${taskId}/zones/`,
                { zones },
            );
            return data;
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ["ocr"] });
        },
    });
}

export function useRereadZone(taskId: number | null) {
    return useMutation({
        mutationFn: async (zoneIndex: number) => {
            const { data } = await apiClient.post<OcrRereadResult>(
                `/ocr/tasks/${taskId}/reread-zone/`,
                { zone_index: zoneIndex },
            );
            return data;
        },
    });
}