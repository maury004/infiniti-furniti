import { describe, expect, it } from "vitest";
import {
  createCustomStateForType,
  listArchetypesForType,
  listFurnitureTypes,
  validateConfig,
} from "../index";
import { testCatalog } from "./fixtures";

describe("selección Tipo → Modelo (FIX-030)", () => {
  it("agrupa arquetipos activos por tipo y resuelve su modelo de catálogo", () => {
    const types = listFurnitureTypes(testCatalog);
    expect(types.map((type) => type.code)).toEqual(["under_stairs_cabinet", "bench"]);
    expect(types.map((type) => type.activeArchetypeCount)).toEqual([1, 1]);
    expect(listArchetypesForType(testCatalog, "under_stairs_cabinet").map((a) => a.id)).toEqual([
      "under_stairs_cabinet",
    ]);
    expect(listArchetypesForType(testCatalog, "bench").map((a) => a.id)).toEqual(["custom_bench"]);
    expect(types[0]).toMatchObject({
      label: "Bajo escalera",
      category: "Especiales",
    });
  });

  it("excluye tipos sin arquetipos activos y arquetipos inactivos", () => {
    const catalog = {
      ...testCatalog,
      archetypes: [
        { ...testCatalog.archetypes[0]!, active: false },
        testCatalog.archetypes[1]!,
      ],
    };
    expect(listFurnitureTypes(catalog).map((type) => type.code)).toEqual(["bench"]);
    expect(listArchetypesForType(catalog, "bench")).toHaveLength(1);
  });

  it("crea un estado válido para personalizar desde cero dentro del tipo", () => {
    const state = createCustomStateForType(testCatalog, "under_stairs_cabinet");
    expect(state.type).toBe("under_stairs_cabinet");
    expect(validateConfig(state, testCatalog).valid).toBe(true);
    expect(() => createCustomStateForType(testCatalog, "desk")).toThrow();
  });
});
