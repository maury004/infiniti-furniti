import { create } from "zustand";
import {
  ConfiguratorStateSchema,
  DEFAULT_THEME,
  createDefaultState,
  normalizeStateForCatalog,
  validateConfig,
  type Catalog,
  type ConfiguratorState,
  type Theme,
} from "../core";
import {
  addConfigurationToCart,
  ApiError,
  fetchCatalog,
  fetchTheme,
  saveArchetypeToOdoo,
  type CartResponse,
} from "../integration/api";
import { captureReferenceImage } from "./referenceImage";
import { applyTheme } from "./theme";

const STORAGE_KEY = "infiniti.configurator.state.v2";

export type CartStatus = "idle" | "submitting" | "success" | "error";
export type LoadStatus = "idle" | "loading" | "ready" | "error";
export type SaveStatus = "idle" | "submitting" | "success" | "error";

export interface ConfiguratorStore {
  catalog: Catalog | null;
  theme: Theme | null;
  config: ConfiguratorState | null;
  archetypeMode: boolean;
  loadStatus: LoadStatus;
  loadError: string | null;
  cartStatus: CartStatus;
  cartError: string | null;
  cartResult: CartResponse | null;
  saveStatus: SaveStatus;
  saveError: string | null;
  pendingKey: string | null;
  initialize: () => Promise<void>;
  resetConfiguration: () => void;
  update: (updater: (draft: ConfiguratorState) => ConfiguratorState) => void;
  setConfig: (next: ConfiguratorState) => boolean;
  addToCart: () => Promise<void>;
  saveArchetype: () => Promise<void>;
  dismissCartFeedback: () => void;
  dismissSaveFeedback: () => void;
}

function readPersisted(): ConfiguratorState | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = ConfiguratorStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function persist(config: ConfiguratorState): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Almacenamiento no disponible (modo privado/cuota): continuar sin persistencia.
  }
}

function clearRequestedArchetypeParam(): void {
  if (typeof window === "undefined" || !window.history?.replaceState) return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("arquetipo") && !url.searchParams.has("archetype")) return;
    url.searchParams.delete("arquetipo");
    url.searchParams.delete("archetype");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // URL no disponible: continuar sin limpiar el parámetro.
  }
}

function readRequestedArchetype(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get("arquetipo")?.trim() || params.get("archetype")?.trim() || null;
  } catch {
    return null;
  }
}

function readArchetypeEditorMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const params = new URLSearchParams(window.location.search);
    const mode = (params.get("modo") || params.get("edit") || "").trim().toLowerCase();
    return mode === "arquetipo" || mode === "archetype" || mode === "1";
  } catch {
    return false;
  }
}

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function describeError(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "Ha ocurrido un error inesperado. Inténtalo de nuevo.";
}

export const useConfiguratorStore = create<ConfiguratorStore>((set, get) => ({
  catalog: null,
  theme: null,
  config: null,
  archetypeMode: false,
  loadStatus: "idle",
  loadError: null,
  cartStatus: "idle",
  cartError: null,
  cartResult: null,
  saveStatus: "idle",
  saveError: null,
  pendingKey: null,

  initialize: async () => {
    if (get().loadStatus === "loading") return;
    set({ loadStatus: "loading", loadError: null });
    try {
      const [catalog, theme] = await Promise.all([
        fetchCatalog(),
        fetchTheme().catch(() => DEFAULT_THEME),
      ]);
      const persisted = readPersisted();
      const normalized = persisted ? normalizeStateForCatalog(persisted, catalog) : null;
      const usablePersisted =
        normalized && validateConfig(normalized, catalog).valid ? normalized : null;
      const requestedCode = readRequestedArchetype();
      const archetypeMode = readArchetypeEditorMode();
      const requestedArchetype = requestedCode
        ? catalog.archetypes.find(
            (archetype) =>
              archetype.active !== false &&
              (archetype.code === requestedCode || archetype.id === requestedCode)
          )
        : undefined;
      const config = requestedArchetype
        ? createDefaultState(catalog, requestedArchetype.id)
        : usablePersisted ?? createDefaultState(catalog);
      if (requestedCode) clearRequestedArchetypeParam();
      if (requestedArchetype || usablePersisted) persist(config);
      applyTheme(theme);
      set({
        catalog,
        theme,
        config,
        archetypeMode,
        loadStatus: "ready",
        loadError: null,
        cartStatus: "idle",
        cartError: null,
        cartResult: null,
        saveStatus: "idle",
        saveError: null,
        pendingKey: null,
      });
    } catch (error) {
      set({
        loadStatus: "error",
        loadError: describeError(error),
      });
    }
  },

  resetConfiguration: () => {
    const catalog = get().catalog;
    if (!catalog) return;
    const next = createDefaultState(catalog);
    persist(next);
    set({
      config: next,
      cartStatus: "idle",
      cartError: null,
      cartResult: null,
      saveStatus: "idle",
      saveError: null,
      pendingKey: null,
    });
  },

  update: (updater) => {
    const current = get().config;
    if (!current) return;
    const next = updater(current);
    if (next === current) return;
    persist(next);
    set((state) => ({
      config: next,
      pendingKey: state.cartStatus === "submitting" ? state.pendingKey : null,
      cartStatus: state.cartStatus === "submitting" ? state.cartStatus : "idle",
      cartError: state.cartStatus === "submitting" ? state.cartError : null,
      cartResult: state.cartStatus === "submitting" ? state.cartResult : null,
      saveStatus: state.saveStatus === "submitting" ? state.saveStatus : "idle",
      saveError: state.saveStatus === "submitting" ? state.saveError : null,
    }));
  },

  setConfig: (next) => {
    const parsed = ConfiguratorStateSchema.safeParse(next);
    if (!parsed.success) return false;
    const catalog = get().catalog;
    const candidate = catalog ? normalizeStateForCatalog(parsed.data, catalog) : parsed.data;
    if (catalog) {
      const validation = validateConfig(candidate, catalog);
      if (!validation.valid) return false;
    }
    persist(candidate);
    set({
      config: candidate,
      cartStatus: "idle",
      cartError: null,
      cartResult: null,
      saveStatus: "idle",
      saveError: null,
      pendingKey: null,
    });
    return true;
  },

  addToCart: async () => {
    const { config, pendingKey, cartStatus, catalog } = get();
    if (!config || !catalog || cartStatus === "submitting") return;

    const validation = validateConfig(config, catalog);
    if (!validation.valid) {
      set({
        cartStatus: "error",
        cartError: validation.errors[0]?.message ?? "La configuración tiene errores bloqueantes.",
      });
      return;
    }

    const key = pendingKey ?? newIdempotencyKey();
    set({ cartStatus: "submitting", cartError: null, cartResult: null, pendingKey: key });
    try {
      const referenceImage = await captureReferenceImage(config, catalog).catch(() => null);
      const result = await addConfigurationToCart(config, key, referenceImage ?? undefined);
      set((state) => {
        if (state.config !== config) {
          return { cartStatus: "idle", cartResult: null, pendingKey: null };
        }
        return { cartStatus: "success", cartResult: result, cartError: null };
      });
    } catch (error) {
      set((state) => {
        if (state.config !== config || state.pendingKey !== key) {
          return { cartStatus: "idle", cartError: null };
        }
        // Conservamos la misma Idempotency-Key para que el reintento no duplique la línea.
        return { cartStatus: "error", cartError: describeError(error) };
      });
    }
  },

  dismissCartFeedback: () => {
    set((state) => ({
      cartStatus: state.cartStatus === "submitting" ? "submitting" : "idle",
      cartError: null,
      cartResult: null,
    }));
  },

  saveArchetype: async () => {
    const { config, catalog, saveStatus } = get();
    if (!config || !catalog || saveStatus === "submitting") return;
    const validation = validateConfig(config, catalog);
    if (!validation.valid) {
      set({
        saveStatus: "error",
        saveError:
          validation.errors[0]?.message ?? "La configuración del arquetipo tiene errores bloqueantes.",
      });
      return;
    }
    set({ saveStatus: "submitting", saveError: null });
    try {
      const referenceImage = await captureReferenceImage(config, catalog).catch(() => null);
      await saveArchetypeToOdoo(config, referenceImage ?? undefined);
      set((state) => {
        if (state.config !== config) {
          return { saveStatus: "idle", saveError: null };
        }
        return { saveStatus: "success", saveError: null };
      });
    } catch (error) {
      set({ saveStatus: "error", saveError: describeError(error) });
    }
  },

  dismissSaveFeedback: () => {
    set((state) => ({
      saveStatus: state.saveStatus === "submitting" ? "submitting" : "idle",
      saveError: null,
    }));
  },
}));
