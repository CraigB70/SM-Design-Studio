import type { ProfilePart } from './types';
import { girth, surfaceAreaM2, massKg } from './geometry';
import { MATERIALS, type MaterialPreset } from './materials';

export interface CostRates {
  /** $/kg sheet */
  perKg: number;
  /** $/m cut or process (optional) */
  perMetreRun: number;
  /** $/fold labour (optional) */
  perFold: number;
}

export const DEFAULT_RATES: CostRates = {
  perKg: 4.5,
  perMetreRun: 0,
  perFold: 0.15,
};

export function materialOf(part: ProfilePart): MaterialPreset | undefined {
  return MATERIALS.find((m) => m.id === part.materialId);
}

export function estimateCost(
  part: ProfilePart,
  qty: number,
  rates: CostRates = DEFAULT_RATES,
  foldCount = 0
): {
  massKg: number;
  areaM2: number;
  girthMm: number;
  materialCost: number;
  processCost: number;
  total: number;
  perPiece: number;
} {
  const mat = materialOf(part);
  const density = mat?.density ?? 7850;
  const priceKg = mat?.pricePerKg ?? rates.perKg;
  const m = massKg(part, density);
  const area = surfaceAreaM2(part);
  const g = girth(part);
  const materialCost = m * priceKg * qty;
  const processCost =
    (rates.perMetreRun * (part.runLength / 1000) + rates.perFold * foldCount) * qty;
  const total = Math.round((materialCost + processCost) * 100) / 100;
  return {
    massKg: Math.round(m * qty * 1000) / 1000,
    areaM2: Math.round(area * qty * 10000) / 10000,
    girthMm: g,
    materialCost: Math.round(materialCost * 100) / 100,
    processCost: Math.round(processCost * 100) / 100,
    total,
    perPiece: Math.round((total / Math.max(qty, 1)) * 100) / 100,
  };
}
