import type { CatalogKind, CatalogPayload } from "../api/catalogs";

/**
 * Чистая функция: payload справочника. sort_order шлём только для
 * organizations (1.155 — у research-types и sites поля нет).
 */
export function buildCatalogPayload(
  kind: CatalogKind,
  form: {
    code: string;
    name: string;
    description: string;
    sortOrder: string;
    isActive: boolean;
    matchPatternsText: string;
    prefixesText: string;
    selectedOrganizationIds: number[];
    selectedResearchTypeIds: number[];
  },
): CatalogPayload {
  const parseList = (text: string): string[] =>
    text
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
  const payload: CatalogPayload = {
    code: form.code.trim(),
    name: form.name.trim(),
    description: form.description,
    is_active: form.isActive,
  };
  if (kind === "organizations") {
    payload.sort_order = Number(form.sortOrder) || 0;
    payload.prefixes = parseList(form.prefixesText);
  }
  if (kind === "sites" || kind === "research-types") {
    payload.match_patterns = parseList(form.matchPatternsText);
  }
  if (kind === "sites") {
    payload.organizations = form.selectedOrganizationIds;
    payload.research_types = form.selectedResearchTypeIds;
  }
  return payload;
}
