import { describe, expect, it } from "vitest";
import { createDefaultState, parseCatalog } from "../catalog";
import { validateConfig } from "../validation";
import { testCatalog } from "./fixtures";

describe("catálogo y estado por defecto", () => {
  it("parsea un catálogo válido y aplica defaults", () => {
    const parsed = parseCatalog({ ...testCatalog, offcuts: undefined, product: { id: 1 } });
    expect(parsed.offcuts).toEqual([]);
    expect(parsed.product.taxIds).toEqual([]);
  });

  it("rechaza catálogos sin materiales", () => {
    expect(() => parseCatalog({ ...testCatalog, materials: [] })).toThrow();
  });

  it("crea un estado inicial válido con materiales del catálogo", () => {
    const state = createDefaultState(testCatalog);
    expect(state.materials.primaryId).toBe("mel-white-18");
    expect(state.materials.secondaryId).toBe("mel-oak-18");
    expect(state.materials.hardwareId).toBe("kit-drawer");
    expect(validateConfig(state, testCatalog).valid).toBe(true);
  });
});
