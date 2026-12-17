import type { TileModule } from './types';
import { createDefaultTile } from './types';

export interface TilePresetDef {
  id: string;
  name: string;
  use: 'roof' | 'cladding';
  description: string;
  build: () => TileModule;
}

function base(
  name: string,
  use: 'roof' | 'cladding',
  patch: Partial<TileModule>
): TileModule {
  return {
    ...createDefaultTile(name),
    use,
    ...patch,
    id: crypto.randomUUID(),
  };
}

export const TILE_PRESETS: TilePresetDef[] = [
  {
    id: 'roof-shingle-3',
    name: 'Roof shingle (3-step)',
    use: 'roof',
    description: 'Classic metal shingle, 3 face steps',
    build: () =>
      base('Roof shingle 3-step', 'roof', {
        width: 400,
        height: 300,
        stepCount: 3,
        stepDepth: 18,
        interlock: { underlap: 25, overlap: 25, upstand: 12 },
        headLap: 40,
        drip: 15,
      }),
  },
  {
    id: 'roof-shingle-4',
    name: 'Roof shingle (4-step)',
    use: 'roof',
    description: 'Deeper relief, 4 steps — similar to demo photo',
    build: () =>
      base('Roof shingle 4-step', 'roof', {
        width: 420,
        height: 320,
        stepCount: 4,
        stepDepth: 22,
        interlock: { underlap: 28, overlap: 28, upstand: 14 },
        headLap: 45,
        drip: 18,
      }),
  },
  {
    id: 'roof-large',
    name: 'Large format roof tile',
    use: 'roof',
    description: 'Wider cover, fewer steps',
    build: () =>
      base('Large roof tile', 'roof', {
        width: 600,
        height: 350,
        stepCount: 2,
        stepDepth: 25,
        interlock: { underlap: 30, overlap: 30, upstand: 15 },
        headLap: 50,
        drip: 20,
      }),
  },
  {
    id: 'clad-panel',
    name: 'Cladding shingle',
    use: 'cladding',
    description: 'Vertical wall panel, subtle steps',
    build: () =>
      base('Cladding shingle', 'cladding', {
        width: 350,
        height: 280,
        stepCount: 3,
        stepDepth: 12,
        interlock: { underlap: 20, overlap: 20, upstand: 10 },
        headLap: 30,
        drip: 10,
        notes: 'Wall cladding module',
      }),
  },
  {
    id: 'clad-wide',
    name: 'Wide cladding panel',
    use: 'cladding',
    description: 'Broader face for feature walls',
    build: () =>
      base('Wide cladding panel', 'cladding', {
        width: 500,
        height: 250,
        stepCount: 2,
        stepDepth: 15,
        interlock: { underlap: 22, overlap: 22, upstand: 11 },
        headLap: 25,
        drip: 12,
      }),
  },
];
