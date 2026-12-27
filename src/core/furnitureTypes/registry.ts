import { z } from "zod";
import {
  CabinetDimensionsSchema,
  CabinetParamsSchema,
  LayoutDimensionsSchema,
  LayoutParamsSchema,
  type CabinetDimensions,
  type CabinetParams,
  type LayoutDimensions,
  type LayoutParams,
} from "../schema";
import {
  FURNITURE_TYPE_BLUEPRINT,
  type FurnitureBlueprint,
  type ImplementedFurnitureTypeCode,
} from "./codes";
import { createCabinetDefaultMenuSteps } from "./defaultMenus";
import type { MenuStepSpec } from "./menuTypes";
import { createLayoutDefaultMenuSteps } from "./layoutMenus";

/**
 * Contrato técnico de un tipo de mueble. El menú y los valores comerciales se
 * administran en Odoo; aquí viven el blueprint, las claves de campo válidas, el
 * menú semilla y los schemas deterministas que validan el estado.
 */
export interface FurnitureTypeDefinition<
  TDimensions = unknown,
  TParams = unknown,
> {
  code: ImplementedFurnitureTypeCode;
  blueprint: FurnitureBlueprint;
  contractVersion: string;
  dimensionsSchema: z.ZodType<TDimensions>;
  paramsSchema: z.ZodType<TParams>;
  /** Claves de campo que Odoo puede referenciar en el menú del tipo. */
  allowedFieldKeys: readonly string[];
  /** Semilla declarativa de pasos y campos para el administrador de Odoo. */
  defaultSteps: readonly MenuStepSpec[];
}

export const CABINET_FIELD_KEYS = [
  "dimensions.widthCm",
  "dimensions.depthCm",
  "dimensions.heightLeftCm",
  "dimensions.heightRightCm",
  "params.topCompartment.enabled",
  "params.topCompartment.heightCm",
  "params.interior.shelvesCount",
  "params.interior.verticalDivisionsPerShelf",
  "params.interior.drawersCount",
  "params.interior.drawerGapMm",
  "params.interior.drawerTypeId",
  "params.backPanel.enabled",
  "params.backPanel.materialId",
  "params.backPanel.thicknessMode",
  "params.backPanel.thicknessMm",
  "params.doors.mode",
  "params.doors.opening",
  "materials.primaryId",
  "materials.secondaryId",
  "materials.hardwareId",
  "viewport.openFactor",
  "viewport.openDoorsFactor",
  "dimensions.heightCm",
  "dimensions.runACm",
  "dimensions.runBCm",
  "dimensions.depthACm",
  "dimensions.depthBCm",
  "dimensions.angleDeg",
  "params.interior.columnsCount",
  "params.interior.rowsCount",
  "params.interior.cubbiesCount",
  "params.interior.drawersPerColumn",
  "params.interior.openShelvesCount",
  "params.interior.nicheEnabled",
  "params.interior.nicheHeightCm",
  "params.interior.shoeLevels",
  "params.interior.shoeTilted",
  "params.interior.benchEnabled",
  "params.interior.benchHeightCm",
  "params.interior.towerEnabled",
  "params.interior.cornerModuleEnabled",
  "params.interior.cornerPostEnabled",
  "params.interior.mirrorEnabled",
  "params.interior.lightEnabled",
  "params.interior.pedestalEnabled",
  "params.interior.pedestalSide",
  "params.interior.pedestalDrawers",
  "params.interior.modestyPanelEnabled",
  "params.interior.cableGrommetEnabled",
  "params.interior.kneeSpaceWidthCm",
  "params.interior.kneeSpaceHeightCm",
  "params.interior.supportType",
  "params.interior.legHeightCm",
  "params.interior.plinthHeightCm",
  "params.interior.wallMounted",
  "params.interior.hangingRodEnabled",
  "params.interior.slideDoorsEnabled",
  "params.interior.hingedDoorsEnabled",
  "params.doors.style",
  "params.bays",
] as const;

const underStairsCabinetDefinition: FurnitureTypeDefinition<
  CabinetDimensions,
  CabinetParams
> = {
  code: "under_stairs_cabinet",
  blueprint: FURNITURE_TYPE_BLUEPRINT.under_stairs_cabinet,
  contractVersion: "1.0.0",
  dimensionsSchema: CabinetDimensionsSchema,
  paramsSchema: CabinetParamsSchema,
  allowedFieldKeys: CABINET_FIELD_KEYS,
  defaultSteps: createCabinetDefaultMenuSteps({ flat: false }),
};

const benchDefinition: FurnitureTypeDefinition<CabinetDimensions, CabinetParams> = {
  code: "bench",
  blueprint: FURNITURE_TYPE_BLUEPRINT.bench,
  contractVersion: "1.0.0",
  dimensionsSchema: CabinetDimensionsSchema,
  paramsSchema: CabinetParamsSchema,
  allowedFieldKeys: CABINET_FIELD_KEYS,
  defaultSteps: createCabinetDefaultMenuSteps({ flat: true }),
};

const layoutDefinition = (
  code: ImplementedFurnitureTypeCode
): FurnitureTypeDefinition<LayoutDimensions, LayoutParams> => ({
  code,
  blueprint: FURNITURE_TYPE_BLUEPRINT[code as keyof typeof FURNITURE_TYPE_BLUEPRINT],
  contractVersion: "1.0.0",
  dimensionsSchema: LayoutDimensionsSchema,
  paramsSchema: LayoutParamsSchema,
  allowedFieldKeys: CABINET_FIELD_KEYS,
  defaultSteps: createLayoutDefaultMenuSteps(code),
});

export const ORGANIZER_FURNITURE_TYPE_DEFINITION = layoutDefinition("organizer");
export const CLOSET_FURNITURE_TYPE_DEFINITION = layoutDefinition("closet");
export const NIGHTSTAND_FURNITURE_TYPE_DEFINITION = layoutDefinition("nightstand");
export const CORNER_CABINET_FURNITURE_TYPE_DEFINITION = layoutDefinition("corner_cabinet");
export const DESK_FURNITURE_TYPE_DEFINITION = layoutDefinition("desk");
export const DRESSER_FURNITURE_TYPE_DEFINITION = layoutDefinition("dresser");
export const SHOE_RACK_FURNITURE_TYPE_DEFINITION = layoutDefinition("shoe_rack");
export const VANITY_FURNITURE_TYPE_DEFINITION = layoutDefinition("vanity");

export type AnyFurnitureTypeDefinition =
  | FurnitureTypeDefinition<CabinetDimensions, CabinetParams>
  | FurnitureTypeDefinition<LayoutDimensions, LayoutParams>;

const REGISTRY: Partial<
  Record<ImplementedFurnitureTypeCode, AnyFurnitureTypeDefinition>
> = {
  under_stairs_cabinet: underStairsCabinetDefinition,
  bench: benchDefinition,
  organizer: ORGANIZER_FURNITURE_TYPE_DEFINITION,
  closet: CLOSET_FURNITURE_TYPE_DEFINITION,
  nightstand: NIGHTSTAND_FURNITURE_TYPE_DEFINITION,
  corner_cabinet: CORNER_CABINET_FURNITURE_TYPE_DEFINITION,
  desk: DESK_FURNITURE_TYPE_DEFINITION,
  dresser: DRESSER_FURNITURE_TYPE_DEFINITION,
  shoe_rack: SHOE_RACK_FURNITURE_TYPE_DEFINITION,
  vanity: VANITY_FURNITURE_TYPE_DEFINITION,
};

export function getFurnitureTypeDefinition(
  code: string
): AnyFurnitureTypeDefinition | undefined {
  return REGISTRY[code as ImplementedFurnitureTypeCode];
}

export const FURNITURE_TYPE_DEFINITIONS = [
  underStairsCabinetDefinition,
  benchDefinition,
  ORGANIZER_FURNITURE_TYPE_DEFINITION,
  CLOSET_FURNITURE_TYPE_DEFINITION,
  NIGHTSTAND_FURNITURE_TYPE_DEFINITION,
  CORNER_CABINET_FURNITURE_TYPE_DEFINITION,
  DESK_FURNITURE_TYPE_DEFINITION,
  DRESSER_FURNITURE_TYPE_DEFINITION,
  SHOE_RACK_FURNITURE_TYPE_DEFINITION,
  VANITY_FURNITURE_TYPE_DEFINITION,
] as const;
