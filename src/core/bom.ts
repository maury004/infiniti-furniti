import { solveGeometry, type FurnitureModel } from "./geometry";
import { computePricing, type PricingResult } from "./pricing";
import type { Catalog, ConfiguratorState } from "./schema";
import type { CutPiece } from "./nesting";

export type {
  BoardCostLine,
  CostBreakdown,
  DoorCostLine,
  DrawerCostLine,
  EdgeBandCostLine,
  FabricationOperationLine,
  HardwareLine,
  OffcutCostLine,
  PublicQuote,
  PublicQuoteError,
  QuoteTotals,
} from "./pricing";

export interface BomResult {
  pieces: CutPiece[];
  hardware: PricingResult["hardware"];
  totals: PricingResult["totals"];
  breakdown: PricingResult["breakdown"];
  fabricationOperations: PricingResult["fabricationOperations"];
  weightKg: number;
  panelCount: number;
  totalAreaM2: number;
}

export function buildBom(
  model: FurnitureModel,
  catalog: Catalog,
  state: ConfiguratorState
): BomResult {
  return computePricing(model, catalog, state);
}

export function buildCutPiecesFromState(
  state: ConfiguratorState,
  catalog: Catalog
): CutPiece[] {
  return buildBom(solveGeometry(state, catalog), catalog, state).pieces;
}
