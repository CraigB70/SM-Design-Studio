/** Profile-based sheet metal (flashing-style) model */

export interface ProfileSegment {
  id: string;
  /** Flange length to bend tangent (mm) — always stored this way internally */
  length: number;
  /** Bend angle AFTER this segment, degrees (interior). Last leg ignored. */
  bendAngle: number;
  label?: string;
}

export interface Hem {
  type: 'none' | 'open' | 'crush' | 'vbead';
  length: number;
  side: 1 | -1;
}

/** How leg lengths are entered/shown in the UI */
export type LengthMode = 'flange' | 'outside';

export interface ProfilePart {
  id: string;
  name: string;
  segments: ProfileSegment[];
  thickness: number;
  runLength: number;
  kFactor: number;
  defaultRadius: number;
  hemStart: Hem;
  hemEnd: Hem;
  units: 'mm' | 'in';
  viewMode: 'folded' | 'unfolded';
  notes?: string;
  /** UI: edit lengths as flange or outside dimensions */
  lengthMode?: LengthMode;
  /** Optional material preset id */
  materialId?: string;
}

export interface FoldLine {
  index: number;
  angle: number;
  position: number;
  allowance: number;
}

export interface FlatPattern {
  girth: number;
  folds: FoldLine[];
  legEnds: number[];
}

export function createDefaultHem(): Hem {
  return { type: 'none', length: 0, side: 1 };
}

export function createEmptyProfile(name = 'New Profile'): ProfilePart {
  return {
    id: crypto.randomUUID(),
    name,
    segments: [
      { id: crypto.randomUUID(), length: 50, bendAngle: 90, label: 'A' },
      { id: crypto.randomUUID(), length: 40, bendAngle: 90, label: 'B' },
      { id: crypto.randomUUID(), length: 30, bendAngle: 180, label: 'C' },
    ],
    thickness: 0.55,
    runLength: 1200,
    kFactor: 0.38,
    defaultRadius: 0.55,
    hemStart: createDefaultHem(),
    hemEnd: createDefaultHem(),
    units: 'mm',
    viewMode: 'folded',
    lengthMode: 'flange',
    materialId: 'gs-055',
  };
}

/** Truly blank profile — empty canvas, click to place points */
export function createBlankProfile(name = 'New Profile'): ProfilePart {
  return {
    id: crypto.randomUUID(),
    name,
    segments: [],
    thickness: 0.55,
    runLength: 1200,
    kFactor: 0.38,
    defaultRadius: 0.55,
    hemStart: createDefaultHem(),
    hemEnd: createDefaultHem(),
    units: 'mm',
    viewMode: 'folded',
    lengthMode: 'flange',
    materialId: 'gs-055',
  };
}

export function createDemoProfile(): ProfilePart {
  return {
    id: crypto.randomUUID(),
    name: 'Apron Flashing',
    segments: [
      { id: crypto.randomUUID(), length: 25, bendAngle: 90, label: 'Upstand' },
      { id: crypto.randomUUID(), length: 80, bendAngle: 95, label: 'Pan' },
      { id: crypto.randomUUID(), length: 35, bendAngle: 180, label: 'Drip' },
    ],
    thickness: 0.55,
    runLength: 2400,
    kFactor: 0.38,
    defaultRadius: 0.55,
    hemStart: createDefaultHem(),
    hemEnd: { type: 'open', length: 10, side: 1 },
    units: 'mm',
    viewMode: 'folded',
    notes: 'Demo apron-style flashing',
    lengthMode: 'flange',
    materialId: 'gs-055',
  };
}
