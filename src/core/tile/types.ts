/** Metal roof / cladding tile (shingle panel) module */

export type TileUse = 'roof' | 'cladding';

export interface TileInterlock {
  underlap: number;
  overlap: number;
  upstand: number;
}

export interface TileModule {
  id: string;
  name: string;
  use: TileUse;
  width: number;
  height: number;
  thickness: number;
  materialId?: string;
  stepCount: number;
  stepDepth: number;
  interlock: TileInterlock;
  headLap: number;
  drip: number;
  notes?: string;
  viewMode: 'folded' | 'unfolded';
}

export interface TileLayout {
  cols: number;
  rows: number;
  gapX: number;
  gapY: number;
}

export function createDefaultTile(name = 'Roof tile module'): TileModule {
  return {
    id: crypto.randomUUID(),
    name,
    use: 'roof',
    width: 400,
    height: 300,
    thickness: 0.55,
    materialId: 'gs-055',
    stepCount: 3,
    stepDepth: 18,
    interlock: { underlap: 25, overlap: 25, upstand: 12 },
    headLap: 40,
    drip: 15,
    viewMode: 'folded',
  };
}

export function createDemoTile(): TileModule {
  return {
    ...createDefaultTile('Metal shingle — demo'),
    width: 420,
    height: 320,
    stepCount: 4,
    stepDepth: 20,
    interlock: { underlap: 28, overlap: 28, upstand: 14 },
    headLap: 45,
    drip: 18,
    notes: 'Example interlocking roof tile module',
  };
}

export function defaultTileLayout(): TileLayout {
  return { cols: 3, rows: 2, gapX: 0, gapY: 0 };
}
