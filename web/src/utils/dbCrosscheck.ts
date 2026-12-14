/** Сверка с БД: какие номера/строки уже существуют (3.x-migration, пачка 2). */
import type { RangeEntry } from "../components/ocr/RangesTable";
import { rangeNumbers } from "./ocrSampleAudit";

export interface ExistingSampleBrief {
    id: number;
    sample_number: string;
    research_type: number;
    container_number: string | null;
    status: string;
    well_name: string | null;
    work_order_number: string | null;
}

const canon = (s: string) => (s ?? "").toUpperCase().replace(/\s+/g, "");

/** Номера из ответа check-existing в канон-множество. */
export function existingNumberSet(existing: ExistingSampleBrief[]): Set<string> {
    return new Set(existing.map((e) => canon(e.sample_number)));
}

/** rangeId строк списка, чьи номера уже есть в БД. */
export function existingRangeIds(ranges: RangeEntry[], existing: Set<string>): Set<string> {
    const out = new Set<string>();
    for (const r of ranges) {
        if (rangeNumbers(r).some((n) => existing.has(canon(n)))) out.add(r.id);
    }
    return out;
}

/** Номера фото/списка, уже присутствующие в БД (для чипов). */
export function existingNumbers(numbers: string[], existing: Set<string>): string[] {
    return numbers.filter((n) => existing.has(canon(n)));
}