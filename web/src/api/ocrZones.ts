/**
 * Сохранение разметки зон на фото (6e-2-web-5).
 * POST /ocr/tasks/{id}/zones/ — backend сохраняет zones и возвращает zones_count;
 * extracted он не пересчитывает, значения полей web берёт из utils/zoneExtract.
 *
 * П4 zone-reread-web: POST /ocr/tasks/{id}/reread-zone/ — перечтение одной зоны
 * (кроп + тёплый демон с подсказками) + чистые хелперы плашки и проводки в поля.
 * П4 reread-verdicts: проводка на ТИ/участок + перечень зон для авто-перечтения.
 */
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiClient } from "./client";
import type { OcrZone, OcrZoneType } from "./ocr";
import type { ZoneExtracted } from "../utils/zoneExtract";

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
    field: "container_number" | "work_order_coded" | "work_order_incoming" | "research_type" | "site";
    value: string;
}

/** Куда подать значение перечтения (чистая функция, тестируется).
 *  Пробы не трогаем: они идут через «Применить к полям». */
export function rereadFieldPatch(zoneType: string, r: OcrRereadResult): RereadFieldPatch | null {
    const value = (r.value || r.text || "").trim();
    if (!value || r.error) return null;
    if (
        zoneType === "container_number" ||
        zoneType === "work_order_coded" ||
        zoneType === "work_order_incoming" ||
        zoneType === "research_type" ||
        zoneType === "site"
    ) {
        return { field: zoneType, value };
    }
    return null;
}

export interface RereadNeed {
    index: number;
    zoneType: OcrZoneType;
}

/** Зоны, по которым общий OCR не дал значения и нужно авто-перечтение.
 *  «Н/З входящий» и пробы не включаем: пустой входящий осмыслен, пробы идут применением. */
export function zonesNeedingReread(
    zones: { type: OcrZoneType }[],
    ex: Partial<Pick<ZoneExtracted, "container_number" | "work_order_coded" | "research_type" | "site">>,
): RereadNeed[] {
    const missing = (t: OcrZoneType): boolean => {
        if (t === "container_number") return !ex.container_number;
        if (t === "work_order_coded") return !ex.work_order_coded;
        if (t === "research_type") return !ex.research_type;
        if (t === "site") return !ex.site;
        return false;
    };
    const out: RereadNeed[] = [];
    zones.forEach((z, i) => {
        if (missing(z.type)) out.push({ index: i, zoneType: z.type });
    });
    return out;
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

/** Память перечтений: новое значение поля (чистая функция, тестируется). */
export function withRereadValue(map: Record<string, string>, field: string, value: string): Record<string, string> {
    return { ...map, [field]: value };
}

/** Фото-номер готовности: память перечтения важнее серверного (П4 reread-verdicts 3b). */
export function resolvePhotoContainerNumber(server: string | null, reread: string | undefined): string | null {
    return reread ?? server;
}