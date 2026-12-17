import type { ProfilePart } from './types';
import { createEmptyProfile, createDefaultHem } from './types';
import { halfRoundSegments } from './geometry';

export interface PresetDef {
  id: string;
  name: string;
  group: 'flashing' | 'gutter' | 'capping';
  description: string;
  build: () => ProfilePart;
}

function segs(
  parts: [number, number, string?][]
): ProfilePart['segments'] {
  return parts.map(([length, bendAngle, label], i) => ({
    id: crypto.randomUUID(),
    length,
    bendAngle,
    label: label || String.fromCharCode(65 + i),
  }));
}

function base(name: string, segments: ProfilePart['segments'], notes?: string): ProfilePart {
  const p = createEmptyProfile(name);
  p.segments = segments;
  p.thickness = 0.55;
  p.runLength = 2400;
  p.kFactor = 0.38;
  p.defaultRadius = 0.55;
  p.materialId = 'gs-055';
  p.lengthMode = 'flange';
  p.notes = notes;
  return p;
}

export const PRESETS: PresetDef[] = [
  {
    id: 'apron',
    name: 'Apron flashing',
    group: 'flashing',
    description: 'Upstand + pan + drip',
    build: () =>
      base(
        'Apron flashing',
        segs([
          [25, 90, 'Upstand'],
          [80, 95, 'Pan'],
          [35, 180, 'Drip'],
        ]),
        'Typical apron against wall / cladding'
      ),
  },
  {
    id: 'barge',
    name: 'Barge flashing',
    group: 'flashing',
    description: 'Roof leg + face + drip',
    build: () =>
      base(
        'Barge flashing',
        segs([
          [40, 90, 'Roof'],
          [70, 90, 'Face'],
          [25, 180, 'Drip'],
        ])
      ),
  },
  {
    id: 'valley',
    name: 'Valley (90° pitch pair)',
    group: 'flashing',
    description: 'Two roof legs meeting at valley',
    build: () =>
      base(
        'Valley flashing',
        segs([
          [60, 120, 'Left'],
          [40, 120, 'Trough'],
          [60, 180, 'Right'],
        ]),
        'Adjust bend angles for actual roof pitch'
      ),
  },
  {
    id: 'soaker',
    name: 'Soaker',
    group: 'flashing',
    description: 'Simple two-leg soaker',
    build: () =>
      base(
        'Soaker',
        segs([
          [50, 90, 'A'],
          [50, 180, 'B'],
        ])
      ),
  },
  {
    id: 'z-flash',
    name: 'Z flashing',
    group: 'flashing',
    description: 'Classic Z / step flashing',
    build: () =>
      base(
        'Z flashing',
        segs([
          [20, 90, 'A'],
          [50, 90, 'B'],
          [20, 180, 'C'],
        ])
      ),
  },
  {
    id: 'box-gutter',
    name: 'Box gutter',
    group: 'gutter',
    description: 'Back · bottom · front · lip',
    build: () => {
      const p = base(
        'Box gutter',
        segs([
          [80, 90, 'Back'],
          [150, 90, 'Bottom'],
          [70, 90, 'Front'],
          [15, 180, 'Lip'],
        ])
      );
      p.thickness = 0.55;
      p.runLength = 3000;
      return p;
    },
  },
  {
    id: 'half-round-150',
    name: 'Half-round Ø150',
    group: 'gutter',
    description: 'Faceted half-round with bead & lip',
    build: () => {
      const p = createEmptyProfile('Half-round Ø150');
      p.segments = halfRoundSegments({
        diameter: 150,
        segments: 8,
        backLip: 25,
        bead: 10,
      }).map((s) => ({ id: crypto.randomUUID(), ...s }));
      p.thickness = 0.55;
      p.runLength = 2400;
      return p;
    },
  },
  {
    id: 'window-head',
    name: 'Window head flashing',
    group: 'flashing',
    description: 'Starter profile · head cover with front drip',
    build: () => base('Window head flashing', segs([
      [25, 90, 'Back upstand'], [90, 90, 'Head cover'], [25, 180, 'Front drip'],
    ]), 'Starter dimensions only — adjust to project details, wall build-up and required end dams.'),
  },
  {
    id: 'window-sill-tray',
    name: 'Window sill tray',
    group: 'flashing',
    description: 'Starter profile · back and front upstands',
    build: () => base('Window sill tray', segs([
      [25, 90, 'Back upstand'], [35, 90, 'Rear return'], [100, 90, 'Sill pan'], [25, 90, 'Front upstand'], [15, 180, 'Front return'],
    ]), 'Starter profile — confirm fall, end dams, drainage slots and installation clearances.'),
  },
  {
    id: 'jamb-flashing',
    name: 'Window jamb flashing',
    group: 'flashing',
    description: 'Starter profile · wall leg and reveal return',
    build: () => base('Window jamb flashing', segs([
      [25, 90, 'Wall leg'], [65, 90, 'Reveal'], [20, 180, 'Return'],
    ]), 'Starter dimensions only — check frame and cladding interfaces before fabrication.'),
  },
  {
    id: 'expansion-cover',
    name: 'Expansion joint cover',
    group: 'capping',
    description: 'Starter profile · raised cover with fixing legs',
    build: () => base('Expansion joint cover', segs([
      [35, 90, 'Fixing leg'], [25, 135, 'Rise'], [80, 45, 'Cover'], [25, 90, 'Rise'], [35, 180, 'Fixing leg'],
    ]), 'Concept starter only — joint movement, sliding details and fixing method require project design.'),
  },
  {
    id: 'ridge-capping',
    name: 'Ridge capping',
    group: 'capping',
    description: 'Starter profile · two roof wings and crown',
    build: () => base('Ridge capping', segs([
      [100, 135, 'Left wing'], [40, 90, 'Crown'], [100, 180, 'Right wing'],
    ]), 'Starter dimensions only — adjust crown and wing angles to roof pitch and roofing system.'),
  },
  {
    id: 'capping',
    name: 'Parapet capping',
    group: 'capping',
    description: 'Outer · top · inner · drip',
    build: () =>
      base(
        'Parapet capping',
        segs([
          [30, 90, 'Outer'],
          [100, 90, 'Top'],
          [40, 90, 'Inner'],
          [20, 180, 'Drip'],
        ])
      ),
  },
];

/** Roof pitch (degrees from horizontal) → interior bend for apron-style turn */
export function pitchToApronInterior(pitchDeg: number): number {
  return Math.round((90 + pitchDeg) * 10) / 10;
}

/** Two equal pitches meeting in a valley → trough interior angle */
export function pitchToValleyInterior(pitchDeg: number): number {
  return Math.round((180 - 2 * pitchDeg) * 10) / 10;
}
