import { describe, expect, it } from "vitest";
import { buildCatalogPayload } from "./catalogPayload";

const BASE = {
  code: "TEST",
  name: "Тест",
  description: "описание",
  sortOrder: "100",
  isActive: true,
  matchPatternsText: "a, b",
  prefixesText: "PRE-A, PRE-B",
  selectedOrganizationIds: [1, 2],
  selectedResearchTypeIds: [10, 20],
};

describe("buildCatalogPayload", () => {
  it("organizations: с sort_order и prefixes", () => {
    const p = buildCatalogPayload("organizations", BASE);
    expect(p.sort_order).toBe(100);
    expect(p.prefixes).toEqual(["PRE-A", "PRE-B"]);
    expect(p.match_patterns).toBeUndefined();
    expect(p.organizations).toBeUndefined();
  });

  it("sites: без sort_order, с match_patterns + два M2M", () => {
    const p = buildCatalogPayload("sites", BASE);
    expect(p.sort_order).toBeUndefined();
    expect(p.match_patterns).toEqual(["a", "b"]);
    expect(p.organizations).toEqual([1, 2]);
    expect(p.research_types).toEqual([10, 20]);
    expect(p.prefixes).toBeUndefined();
  });

  it("research-types: без sort_order, с match_patterns, без M2M", () => {
    const p = buildCatalogPayload("research-types", BASE);
    expect(p.sort_order).toBeUndefined();
    expect(p.match_patterns).toEqual(["a", "b"]);
    expect(p.organizations).toBeUndefined();
    expect(p.research_types).toBeUndefined();
  });

  it("пустой matchPatternsText → пустой список", () => {
    const p = buildCatalogPayload("research-types", { ...BASE, matchPatternsText: "" });
    expect(p.match_patterns).toEqual([]);
  });

  it("trim в code и name", () => {
    const p = buildCatalogPayload("sites", { ...BASE, code: " TEST ", name: " X " });
    expect(p.code).toBe("TEST");
    expect(p.name).toBe("X");
  });
});
