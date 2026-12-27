import { requireMaterial } from "./catalog";
import { solveLayoutGeometry } from "./layoutGeometry";
import type { Catalog, ConfiguratorState, ValidationIssue } from "./schema";
import type { GrainAxis } from "./nesting";

export interface Vec3Mm {
  x: number;
  y: number;
  z: number;
}

export type PanelRole =
  | "side"
  | "bottom"
  | "top"
  | "shelf"
  | "vertical_divider"
  | "back_panel"
  | "door"
  | "drawer_front"
  | "top_compartment_base"
  | "plinth"
  | "leg"
  | "worktop"
  | "modesty_panel"
  | "mirror"
  | "corner_post"
  | "rod"
  | "shoe_shelf"
  | "drawer_box"
  | "desk_support"
  | "pedestal_side"
  | "panel_front"
  | "bay_divider"
  | "bench_top";

export interface PanelBox {
  id: string;
  label: string;
  role: PanelRole;
  materialId: string;
  thicknessMm: number;
  grain: GrainAxis;
  sizeMm: Vec3Mm;
  positionMm: Vec3Mm;
  rotationZRad: number;
  flat: { widthMm: number; heightMm: number };
  edgeBanding?: { top?: boolean; bottom?: boolean; left?: boolean; right?: boolean };
}

export type OpeningType = "drawer" | "door" | "slide";

export interface Opening {
  id: string;
  type: OpeningType;
  panelId: string;
  travelMm: number;
  direction?: "left" | "right" | "up" | "down";
}

export type HardwareRole =
  | "drawer_slide"
  | "door_hinge"
  | "handle"
  | "rod"
  | "rod_support"
  | "leg"
  | "slide_rail"
  | "grommet"
  | "hanger"
  | "wall_fixing"
  | "adjustable_foot"
  | "other";

export interface HardwarePlacement {
  id: string;
  hardwareId: string;
  role: HardwareRole;
  quantity: number;
  unit: "unit" | "m";
  panelId?: string;
  lengthMm?: number;
  positionMm: Vec3Mm;
}

export interface FurnitureModel {
  archetype: ConfiguratorState["archetype"];
  boundsMm: {
    widthMm: number;
    depthMm: number;
    heightLeftMm: number;
    heightRightMm: number;
    heightMaxMm: number;
  };
  panels: PanelBox[];
  openings: Opening[];
  /** Consumos y posiciones de herrajes/accesorios para BOM, costos y fabricación. */
  hardwarePlacements: HardwarePlacement[];
  /** Subconjunto de accesorios (barras, patas, pasacables, fijaciones, etc.). */
  accessories: HardwarePlacement[];
  doors: ConfiguratorState["params"]["doors"];
  warnings: ValidationIssue[];
}

export interface InteriorBounds {
  flat: boolean;
  slopeAngleRad: number;
  innerWidthMm: number;
  bottomYmm: number;
  ceilingYmm: number;
  availableHeightMm: number;
  topCompartmentBaseTopYmm: number | null;
  drawer: DrawerLayout;
}

export interface DrawerLayout {
  count: number;
  columns: number;
  totalCount: number;
  gapMm: number;
  widthMm: number;
  heightMm: number;
  zoneHeightMm: number;
  stackHeightMm: number;
  startYmm: number;
  lastTopYmm: number;
  availableHeightMm: number;
}

const toMm = (cm: number): number => Math.round(cm * 10);
const drawerMinHeightMm = 120;
const drawerMinFrontWidthMm = 50;

export function computeInteriorBounds(state: ConfiguratorState, catalog: Catalog): InteriorBounds {
  const primary = requireMaterial(catalog, state.materials.primaryId);
  const secondary = requireMaterial(catalog, state.materials.secondaryId);
  const t = primary.thicknessMm;
  const ts = secondary.thicknessMm;
  const W = toMm(state.dimensions.widthCm);
  const D = toMm(state.dimensions.depthCm);
  const hL = toMm(state.dimensions.heightLeftCm);
  const hR = toMm(state.dimensions.heightRightCm);
  const minH = Math.min(hL, hR);
  const flat = hL === hR;
  const slopeAngleRad = Math.atan2(hR - hL, W);
  const innerWidthMm = Math.max(100, W - 2 * t);
  const bottomYmm = t;

  const topPanelClearance = flat ? ts + 10 : Math.ceil(t / Math.max(0.2, Math.cos(slopeAngleRad))) + 10;
  const compHeightMm = state.params.topCompartment.enabled ? toMm(state.params.topCompartment.heightCm) : 0;
  const topCompartmentBaseTopYmm =
    state.params.topCompartment.enabled ? minH - topPanelClearance - compHeightMm : null;

  const ceilingYmm =
    topCompartmentBaseTopYmm !== null
      ? topCompartmentBaseTopYmm - t
      : minH - topPanelClearance;

  const availableHeightMm = Math.max(0, ceilingYmm - bottomYmm);
  const n = state.params.interior.drawersCount;
  const columns = Math.max(1, Math.round(state.params.interior.verticalDivisionsPerShelf) + 1);
  const gapMm = state.params.interior.drawerGapMm;
  const compartmentWidthMm =
    (innerWidthMm - (Math.max(1, columns) - 1) * t) / Math.max(1, columns);
  // Los cajones se homologan al vano entre divisiones: descuentan el espesor
  // de las divisiones verticales y las holguras a ambos lados.
  const widthMm = Math.max(1, compartmentWidthMm - 2 * gapMm);

  if (n <= 0) {
    return {
      flat,
      slopeAngleRad,
      innerWidthMm,
      bottomYmm,
      ceilingYmm,
      availableHeightMm,
      topCompartmentBaseTopYmm,
      drawer: {
        count: 0,
        columns: 1,
        totalCount: 0,
        gapMm,
        widthMm,
        heightMm: 0,
        zoneHeightMm: 0,
        stackHeightMm: 0,
        startYmm: bottomYmm + gapMm,
        lastTopYmm: bottomYmm + gapMm,
        availableHeightMm: Math.max(0, availableHeightMm - 2 * gapMm),
      },
    };
  }

  const usableForDrawers = Math.max(0, availableHeightMm - 2 * gapMm);
  const desiredZone = Math.max(
    drawerMinHeightMm * n + gapMm * (n - 1),
    Math.floor(minH * 0.25)
  );
  const zoneHeightMm = Math.min(desiredZone, usableForDrawers);
  const heightMm = Math.max(1, Math.floor((zoneHeightMm - gapMm * (n - 1)) / n));
  const stackHeightMm = n * heightMm + (n - 1) * gapMm;
  const startYmm = bottomYmm + gapMm;

  return {
    flat,
    slopeAngleRad,
    innerWidthMm,
    bottomYmm,
    ceilingYmm,
    availableHeightMm,
    topCompartmentBaseTopYmm,
    drawer: {
      count: n,
      columns,
      totalCount: n * columns,
      gapMm,
      widthMm,
      heightMm,
      zoneHeightMm,
      stackHeightMm,
      startYmm,
      lastTopYmm: startYmm + stackHeightMm,
      availableHeightMm: usableForDrawers,
    },
  };
}

export function drawerMinimumStackMm(count: number, gapMm: number): number {
  if (count <= 0) return 0;
  return drawerMinHeightMm * count + gapMm * (count - 1);
}

export function drawerMinWidthMm(): number {
  return drawerMinFrontWidthMm;
}

export function solveGeometry(
  state: ConfiguratorState,
  catalog: Catalog,
  options: { instanceId?: string } = {}
): FurnitureModel {
  if (state.type !== "under_stairs_cabinet" && state.type !== "bench") {
    return solveLayoutGeometry(state, catalog, options.instanceId ?? "m1");
  }
  const instanceId = options.instanceId ?? "m1";
  const primary = requireMaterial(catalog, state.materials.primaryId);
  const secondary = requireMaterial(catalog, state.materials.secondaryId);
  const t = primary.thicknessMm;
  const ts = secondary.thicknessMm;
  const W = toMm(state.dimensions.widthCm);
  const D = toMm(state.dimensions.depthCm);
  const hL = toMm(state.dimensions.heightLeftCm);
  const hR = toMm(state.dimensions.heightRightCm);
  const bounds = computeInteriorBounds(state, catalog);
  const panels: PanelBox[] = [];
  const openings: Opening[] = [];
  const hardwarePlacements: HardwarePlacement[] = [];
  const warnings: ValidationIssue[] = [];

  panels.push(
    {
      id: `${instanceId}-side-l`,
      label: "Lateral izquierdo",
      role: "side",
      materialId: primary.id,
      thicknessMm: t,
      grain: "vertical",
      sizeMm: { x: t, y: hL, z: D },
      positionMm: { x: t / 2, y: hL / 2, z: D / 2 },
      rotationZRad: 0,
      flat: { widthMm: D, heightMm: hL },
      edgeBanding: { top: true, bottom: true, left: true, right: true },
    },
    {
      id: `${instanceId}-side-r`,
      label: "Lateral derecho",
      role: "side",
      materialId: primary.id,
      thicknessMm: t,
      grain: "vertical",
      sizeMm: { x: t, y: hR, z: D },
      positionMm: { x: W - t / 2, y: hR / 2, z: D / 2 },
      rotationZRad: 0,
      flat: { widthMm: D, heightMm: hR },
      edgeBanding: { top: true, bottom: true, left: true, right: true },
    }
  );

  panels.push({
    id: `${instanceId}-bottom`,
    label: "Base inferior",
    role: "bottom",
    materialId: primary.id,
    thicknessMm: t,
    grain: "horizontal",
    sizeMm: { x: bounds.innerWidthMm, y: t, z: D },
    positionMm: { x: W / 2, y: t / 2, z: D / 2 },
    rotationZRad: 0,
    flat: { widthMm: bounds.innerWidthMm, heightMm: D },
    edgeBanding: { top: true },
  });

  if (bounds.flat) {
    panels.push({
      id: `${instanceId}-top`,
      label: "Cubierta superior",
      role: "top",
      materialId: secondary.id,
      thicknessMm: ts,
      grain: "horizontal",
      sizeMm: { x: W, y: ts, z: D },
      positionMm: { x: W / 2, y: hL + ts / 2, z: D / 2 },
      rotationZRad: 0,
      flat: { widthMm: W, heightMm: D },
      edgeBanding: { top: true, bottom: true, left: true, right: true },
    });
  } else {
    const span = Math.hypot(W, hR - hL);
    const angle = bounds.slopeAngleRad;
    panels.push({
      id: `${instanceId}-top`,
      label: "Cubierta superior inclinada",
      role: "top",
      materialId: secondary.id,
      thicknessMm: ts,
      grain: "horizontal",
      sizeMm: { x: span, y: ts, z: D },
      positionMm: {
        x: W / 2,
        y: (hL + hR) / 2 + (ts / 2) * Math.cos(angle),
        z: D / 2,
      },
      rotationZRad: angle,
      flat: { widthMm: Math.round(span), heightMm: D },
      edgeBanding: { top: true, bottom: true, left: true, right: true },
    });
  }

  if (bounds.topCompartmentBaseTopYmm !== null) {
    const topY = bounds.topCompartmentBaseTopYmm;
    panels.push({
      id: `${instanceId}-top-compartment-base`,
      label: "Base maletero superior",
      role: "top_compartment_base",
      materialId: primary.id,
      thicknessMm: t,
      grain: "horizontal",
      sizeMm: { x: bounds.innerWidthMm, y: t, z: D },
      positionMm: { x: W / 2, y: topY - t / 2, z: D / 2 },
      rotationZRad: 0,
      flat: { widthMm: bounds.innerWidthMm, heightMm: D },
      edgeBanding: { top: true },
    });
  }

  const shelfCount = state.params.interior.shelvesCount;
  const divisionsPerLevel = state.params.interior.verticalDivisionsPerShelf;
  const shelfDepthMm = Math.max(80, D - 20);
  // Cara inferior real de la cubierta en cada x: la cubierta plana apoya en
  // hL y la inclinada sigue la pendiente entre hL y hR.
  const coverUnderYAt = (x: number) => hL + ((hR - hL) * x) / W;
  const shelfTops: number[] = [];
  // Si hay cajones, las repisas se distribuyen por encima del bloque de
  // cajones para no atravesarlos; el bloque de cajones queda homogéneo.
  const shelfZoneBottomY =
    bounds.drawer.count > 0
      ? Math.min(bounds.ceilingYmm - Math.max(1, t), bounds.drawer.lastTopYmm + bounds.drawer.gapMm)
      : bounds.bottomYmm;
  const shelfZoneHeight = Math.max(1, bounds.ceilingYmm - shelfZoneBottomY);
  for (let i = 0; i < shelfCount; i++) {
    const fraction = (i + 1) / (shelfCount + 1);
    const shelfTopY = shelfZoneBottomY + shelfZoneHeight * fraction;
    shelfTops.push(shelfTopY);
    panels.push({
      id: `${instanceId}-shelf-${i + 1}`,
      label: `Repisa ${i + 1}`,
      role: "shelf",
      materialId: primary.id,
      thicknessMm: t,
      grain: "horizontal",
      sizeMm: { x: bounds.innerWidthMm, y: t, z: shelfDepthMm },
      positionMm: { x: W / 2, y: shelfTopY - t / 2, z: D / 2 },
      rotationZRad: 0,
      flat: { widthMm: bounds.innerWidthMm, heightMm: shelfDepthMm },
      edgeBanding: { top: true },
    });
  }

  if (divisionsPerLevel > 0) {
    // Cara inferior real de la cubierta en cada x: la cubierta plana apoya en
    // hL y la inclinada sigue la pendiente entre hL y hR. Las divisiones deben
    // llegar hasta esa cara (no hasta el techo util interior con holgura).
    const addVerticalDivisions = (
      idPrefix: string,
      labelBase: string,
      bottomY: number,
      topYAt: (x: number) => number
    ) => {
      for (let j = 0; j < divisionsPerLevel; j++) {
        const compartmentWidth =
          (bounds.innerWidthMm - divisionsPerLevel * t) / (divisionsPerLevel + 1);
        const dividerX = t + compartmentWidth * (j + 1) + t * (j + 0.5);
        const topY = topYAt(dividerX);
        const heightMm = topY - bottomY;
        if (heightMm <= 0) continue;
        const flatHeight = Math.max(1, Math.round(heightMm));
        panels.push({
          id: `${idPrefix}-${j + 1}`,
          label: `${labelBase} ${j + 1}`,
          role: "vertical_divider",
          materialId: primary.id,
          thicknessMm: t,
          grain: "vertical",
          sizeMm: { x: t, y: heightMm, z: shelfDepthMm },
          positionMm: {
            x: dividerX,
            y: bottomY + heightMm / 2,
            z: D / 2,
          },
          rotationZRad: 0,
          flat: { widthMm: shelfDepthMm, heightMm: flatHeight },
          edgeBanding: { right: true },
        });
      }
    };

    // Cada división horizontal del cuerpo (fondo/cajones, vanos entre repisas y
    // último vano) recibe sus propias divisiones verticales. Sin repisas, el
    // espacio inferior se considera una división horizontal más.
    for (let level = 0; level <= shelfCount; level++) {
      const levelBottomY = level === 0 ? bounds.bottomYmm : shelfTops[level - 1]!;
      if (level < shelfCount) {
        const levelTopY = shelfTops[level]! - t;
        addVerticalDivisions(
          `${instanceId}-level-${level + 1}-divider`,
          `División vertical nivel ${level + 1} -`,
          levelBottomY,
          () => levelTopY
        );
      } else if (bounds.topCompartmentBaseTopYmm !== null) {
        // Bajo el maletero, la división llega a la cara inferior de su base.
        const levelTopY = bounds.topCompartmentBaseTopYmm - t;
        addVerticalDivisions(
          `${instanceId}-level-${level + 1}-divider`,
          `División vertical nivel ${level + 1} -`,
          levelBottomY,
          () => levelTopY
        );
      } else {
        addVerticalDivisions(
          `${instanceId}-level-${level + 1}-divider`,
          `División vertical nivel ${level + 1} -`,
          levelBottomY,
          coverUnderYAt
        );
      }
    }

    // El maletero superior, cuando existe, es otra división horizontal que
    // también llega hasta la cara inferior de la cubierta.
    if (bounds.topCompartmentBaseTopYmm !== null) {
      addVerticalDivisions(
        `${instanceId}-top-compartment-divider`,
        "División vertical maletero -",
        bounds.topCompartmentBaseTopYmm,
        coverUnderYAt
      );
    }
  }

  if (state.params.backPanel?.enabled) {
    const backMaterial = requireMaterial(catalog, state.params.backPanel.materialId);
    const backThicknessMm =
      state.params.backPanel.thicknessMode === "same" ? primary.thicknessMm : state.params.backPanel.thicknessMm;
    const safeThicknessMm = Math.min(Math.max(backThicknessMm, 0.5), 50);
    // El respaldo se dibuja y se corta como un tablero propio, con su material,
    // color y espesor; cubre el ancho interior entre laterales.
    const backTopY = Math.min(
      hL + ((hR - hL) * t) / W,
      hL + ((hR - hL) * (W - t)) / W
    );
    const backHeightMm = Math.max(1, backTopY - bounds.bottomYmm);
    panels.push({
      id: `${instanceId}-back-panel`,
      label: "Respaldo",
      role: "back_panel",
      materialId: backMaterial.id,
      thicknessMm: safeThicknessMm,
      grain: "vertical",
      sizeMm: { x: bounds.innerWidthMm, y: backHeightMm, z: safeThicknessMm },
      positionMm: {
        x: W / 2,
        y: bounds.bottomYmm + backHeightMm / 2,
        z: safeThicknessMm / 2,
      },
      rotationZRad: 0,
      flat: { widthMm: bounds.innerWidthMm, heightMm: Math.round(backHeightMm) },
    });
  }

  const drawer = bounds.drawer;
  for (let i = 0; i < drawer.count; i++) {
    const centerY = drawer.startYmm + i * (drawer.heightMm + drawer.gapMm) + drawer.heightMm / 2;
    const compartmentWidthMm =
      (bounds.innerWidthMm - (Math.max(1, drawer.columns) - 1) * t) / Math.max(1, drawer.columns);
    for (let j = 0; j < drawer.columns; j++) {
      const frontX = t + j * (compartmentWidthMm + t) + drawer.gapMm + drawer.widthMm / 2;
      const panelId = `${instanceId}-drawer-front-${i + 1}-${j + 1}`;
      panels.push({
        id: panelId,
        label: `Frente cajón ${i + 1} - ${j + 1}`,
        role: "drawer_front",
        materialId: secondary.id,
        thicknessMm: ts,
        grain: "horizontal",
        sizeMm: { x: Math.max(1, drawer.widthMm), y: drawer.heightMm, z: ts },
        positionMm: { x: frontX, y: centerY, z: D + ts / 2 + 2 },
        rotationZRad: 0,
        flat: { widthMm: Math.max(1, drawer.widthMm), heightMm: drawer.heightMm },
        edgeBanding: { top: true, bottom: true, left: true, right: true },
      });
      openings.push({
        id: `${instanceId}-drawer-opening-${i + 1}-${j + 1}`,
        type: "drawer",
        panelId,
        travelMm: Math.max(150, D - 50),
      });
      hardwarePlacements.push({
        id: `${instanceId}-drawer-slide-${i + 1}-${j + 1}`,
        hardwareId: state.materials.hardwareId,
        role: "drawer_slide",
        quantity: 1,
        unit: "unit",
        panelId,
        positionMm: { x: frontX, y: centerY, z: D / 2 },
      });
    }
  }

  const doorMode = state.params.doors?.mode ?? "none";
  if (doorMode !== "none") {
    const doorGap = Math.max(0, drawer.gapMm);
    const doorMaterial = secondary;
    const doorThickness = ts;
    const doorZ = D + ts / 2 + 2;
    const drawerTopWithClearance = drawer.count > 0 ? drawer.lastTopYmm : bounds.bottomYmm;
    const topCompartmentTop =
      bounds.topCompartmentBaseTopYmm !== null
        ? bounds.topCompartmentBaseTopYmm - t
        : null;

    const addDoor = (
      id: string,
      label: string,
      xCenter: number,
      widthMm: number,
      bottomY: number,
      topY: number
    ) => {
      const clearHeight = topY - bottomY;
      if (clearHeight <= 0 || widthMm <= 0) return;
      const doorHeight = clearHeight - 2 * doorGap;
      const doorWidth = widthMm - doorGap;
      if (doorHeight <= 0.5 || doorWidth <= 0.5) return;
      panels.push({
        id,
        label,
        role: "door",
        materialId: doorMaterial.id,
        thicknessMm: doorThickness,
        grain: "vertical",
        sizeMm: { x: doorWidth, y: doorHeight, z: doorThickness },
        positionMm: { x: xCenter, y: (bottomY + topY) / 2, z: doorZ },
        rotationZRad: 0,
        flat: { widthMm: Math.max(1, Math.round(doorWidth)), heightMm: Math.max(1, Math.round(doorHeight)) },
        edgeBanding: { top: true, bottom: true, left: true, right: true },
      });
    };

    if (doorMode === "horizontal") {
      // Una puerta por cada división horizontal libre de cajones.
      for (let level = 0; level <= shelfCount; level++) {
        const levelBottomY = level === 0 ? bounds.bottomYmm : shelfTops[level - 1]!;
        const levelTopY =
          level < shelfCount
            ? shelfTops[level]! - t
            : topCompartmentTop !== null
              ? topCompartmentTop
              : Math.min(coverUnderYAt(t), coverUnderYAt(W - t));
        // Nunca se solapa con la zona de cajones.
        if (drawer.count > 0 && levelBottomY < drawer.lastTopYmm - 1e-6) {
          continue;
        }
        if (levelTopY <= levelBottomY) continue;
        addDoor(
          `${instanceId}-door-level-${level + 1}`,
          `Puerta nivel ${level + 1}`,
          W / 2,
          bounds.innerWidthMm,
          levelBottomY,
          levelTopY
        );
      }
    } else {
      // Una puerta por cada columna vertical, desde encima de los cajones
      // hasta la cubierta (o la base del maletero). Nunca sobrepone cajones.
      const columns = Math.max(1, divisionsPerLevel + 1);
      const columnSpan = bounds.innerWidthMm / columns;
      const doorBottomY = drawerTopWithClearance;
      for (let j = 0; j < columns; j++) {
        const xLeft = t + columnSpan * j;
        const xRight = t + columnSpan * (j + 1);
        const xCenter = (xLeft + xRight) / 2;
        const topY = topCompartmentTop !== null
          ? topCompartmentTop
          : Math.min(coverUnderYAt(xLeft), coverUnderYAt(xRight));
        addDoor(
          `${instanceId}-door-column-${j + 1}`,
          `Puerta columna ${j + 1}`,
          xCenter,
          columnSpan,
          doorBottomY,
          topY
        );
      }
    }
  }

  return {
    archetype: state.archetype,
    boundsMm: {
      widthMm: W,
      depthMm: D + (drawer.count > 0 ? ts + 2 : 0),
      heightLeftMm: hL,
      heightRightMm: hR,
      heightMaxMm: Math.max(hL, hR) + ts,
    },
    panels,
    openings,
    hardwarePlacements,
    accessories: hardwarePlacements.filter((placement) => placement.role !== "drawer_slide"),
    doors: {
      mode: state.params.doors?.mode ?? "none",
      opening: state.params.doors?.opening ?? "left",
    },
    warnings,
  };
}
