/**
 * Хуки справочников: типы исследования, участки, организации.
 * 
 * ТД-38: добавлено поле can_delete.
 */
import {
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";

import { apiClient } from "./client";
import type { PaginatedResponse } from "./types";

// ============================================================
// Типы
// ============================================================

export interface ResearchType {
    id: number;
    code: string;
    name: string;
    match_patterns: string[];
    description: string;
    is_active: boolean;
    can_delete: boolean;
}

export interface Site {
    id: number;
    code: string;
    name: string;
    match_patterns: string[];
    description: string;
    organizations: number[];
    research_types: number[];
    is_active: boolean;
    can_delete: boolean;
}

export interface Organization {
    id: number;
    code: string;
    name: string;
    prefixes: string[];
    description: string;
    sort_order: number;
    is_active: boolean;
    can_delete: boolean;
}

/** Универсальная форма payload для трёх справочников. */
export interface CatalogPayload {
    code: string;
    name: string;
    description: string;
    sort_order?: number;
    is_active: boolean;
    /** Для `Site` и `ResearchType`. */
    match_patterns?: string[];
    /** Только для `Organization`. */
    prefixes?: string[];
    /** Только для `Site`. */
    organizations?: number[];
    /** Только для `Site`. */
    research_types?: number[];
}

export type CatalogKind = "research-types" | "sites" | "organizations";

/** Соответствие `kind` → URL и query-key. */
export const CATALOG_META: Record<
    CatalogKind,
    { url: string; queryKey: string }
> = {
    "research-types": {
        url: "/research-types/",
        queryKey: "research-types",
    },
    sites: {
        url: "/sites/",
        queryKey: "sites",
    },
    organizations: {
        url: "/organizations/",
        queryKey: "organizations",
    },
};

// ============================================================
// Список (для фильтров и отображения)
// ============================================================

async function fetchList<T>(url: string): Promise<T[]> {
    const { data } = await apiClient.get<PaginatedResponse<T>>(url);
    return data.results;
}

export function useResearchTypes() {
    return useQuery({
        queryKey: ["research-types"],
        queryFn: () => fetchList<ResearchType>("/research-types/"),
        staleTime: 5 * 60_000,
    });
}

export function useSites() {
    return useQuery({
        queryKey: ["sites"],
        queryFn: () => fetchList<Site>("/sites/"),
        staleTime: 5 * 60_000,
    });
}

export function useOrganizations() {
    return useQuery({
        queryKey: ["organizations"],
        queryFn: () => fetchList<Organization>("/organizations/"),
        staleTime: 5 * 60_000,
    });
}

// ============================================================
// CRUD
// ============================================================

async function createOne<T>(
    kind: CatalogKind,
    payload: CatalogPayload,
): Promise<T> {
    const meta = CATALOG_META[kind];
    const { data } = await apiClient.post<T>(meta.url, payload);
    return data;
}

async function updateOne<T>(
    kind: CatalogKind,
    id: number,
    payload: Partial<CatalogPayload>,
): Promise<T> {
    const meta = CATALOG_META[kind];
    const { data } = await apiClient.patch<T>(
        `${meta.url}${id}/`,
        payload,
    );
    return data;
}

async function deleteOne(kind: CatalogKind, id: number): Promise<void> {
    const meta = CATALOG_META[kind];
    await apiClient.delete(`${meta.url}${id}/`);
}

export function useCreateCatalog(kind: CatalogKind) {
    const qc = useQueryClient();
    const meta = CATALOG_META[kind];
    return useMutation({
        mutationFn: (payload: CatalogPayload) =>
            createOne(kind, payload),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: [meta.queryKey] });
        },
    });
}

export function useUpdateCatalog(kind: CatalogKind) {
    const qc = useQueryClient();
    const meta = CATALOG_META[kind];
    return useMutation({
        mutationFn: ({ id, payload }: {
            id: number;
            payload: Partial<CatalogPayload>;
        }) => updateOne(kind, id, payload),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: [meta.queryKey] });
        },
    });
}

export function useDeleteCatalog(kind: CatalogKind) {
    const qc = useQueryClient();
    const meta = CATALOG_META[kind];
    return useMutation({
        mutationFn: (id: number) => deleteOne(kind, id),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: [meta.queryKey] });
        },
    });
}