/** Shop material presets — thickness, default K, inside radius, density, indicative $/kg */

export interface MaterialPreset {
  id: string;
  name: string;
  thickness: number;
  kFactor: number;
  radius: number;
  density: number;
  /** Indicative material price $/kg (edit for your region) */
  pricePerKg: number;
  notes?: string;
}

export const MATERIALS: MaterialPreset[] = [
  {
    id: 'gs-055',
    name: 'Galv / Zincalume 0.55',
    thickness: 0.55,
    kFactor: 0.38,
    radius: 0.55,
    density: 7850,
    pricePerKg: 3.8,
    notes: 'Common flashing gauge',
  },
  {
    id: 'gs-042',
    name: 'Galv / Zincalume 0.42',
    thickness: 0.42,
    kFactor: 0.4,
    radius: 0.42,
    density: 7850,
    pricePerKg: 3.6,
  },
  {
    id: 'gs-075',
    name: 'Galv / Zincalume 0.75',
    thickness: 0.75,
    kFactor: 0.36,
    radius: 0.75,
    density: 7850,
    pricePerKg: 3.9,
  },
  {
    id: 'gs-100',
    name: 'Galv steel 1.0',
    thickness: 1.0,
    kFactor: 0.35,
    radius: 1.0,
    density: 7850,
    pricePerKg: 3.5,
  },
  {
    id: 'alu-070',
    name: 'Aluminium 0.70',
    thickness: 0.7,
    kFactor: 0.33,
    radius: 0.7,
    density: 2700,
    pricePerKg: 8.5,
  },
  {
    id: 'ss-055',
    name: 'Stainless 0.55',
    thickness: 0.55,
    kFactor: 0.35,
    radius: 0.55,
    density: 8000,
    pricePerKg: 12,
  },
  {
    id: 'cu-055',
    name: 'Copper 0.55',
    thickness: 0.55,
    kFactor: 0.38,
    radius: 0.55,
    density: 8960,
    pricePerKg: 18,
  },
];

export function findMaterial(id: string): MaterialPreset | undefined {
  return MATERIALS.find((m) => m.id === id);
}

export function matchMaterialByThickness(t: number): MaterialPreset | undefined {
  let best: MaterialPreset | undefined;
  let bestD = Infinity;
  for (const m of MATERIALS) {
    const d = Math.abs(m.thickness - t);
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  return bestD < 0.15 ? best : undefined;
}
