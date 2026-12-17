import type { ProfilePart, ProfileSegment, FlatPattern, FoldLine, Hem } from './types';
import {
  bendAllowance as baFormula,
  bendDetails,
  type BendDetail,
} from './bends';

export interface Point2 {
  x: number;
  y: number;
}

export function bendAllowance(
  angleDeg: number,
  radius: number,
  thickness: number,
  kFactor: number
): number {
  return baFormula(angleDeg, radius, thickness, kFactor);
}

export function hemGirth(h: Hem): number {
  if (h.type === 'none' || h.length <= 0) return 0;
  if (h.type === 'vbead') return h.length * 2 + 5;
  return h.length;
}

/** Shop fold ops for a hem: crush/squash = 2 folds, open ≈ 2, v-bead ≈ 2 */
export function hemFoldCount(h: Hem): number {
  if (h.type === 'none' || h.length <= 0) return 0;
  if (h.type === 'crush') return 2; // fold over + flatten
  if (h.type === 'open') return 2;
  if (h.type === 'vbead') return 2;
  return 0;
}

/** Profile corner bends only (excludes hems) */
export function profileBendCount(part: ProfilePart): number {
  return developFlat(part).folds.length;
}

/**
 * Total folds to form the part:
 * real profile bends + hem operations (squash/crush counts as 2).
 */
export function totalFoldCount(part: ProfilePart): number {
  return (
    profileBendCount(part) +
    hemFoldCount(part.hemStart) +
    hemFoldCount(part.hemEnd)
  );
}


/** Develop flat pattern: flange lengths + BA between bends + hems */
export function developFlat(part: ProfilePart): FlatPattern {
  const folds: FoldLine[] = [];
  const legEnds: number[] = [];
  let pos = 0;
  if (!part.segments?.length) {
    return { girth: 0, folds, legEnds };
  }

  const startHem = hemGirth(part.hemStart);
  if (startHem > 0) {
    pos += startHem;
  }

  const segs = part.segments;
  for (let i = 0; i < segs.length; i++) {
    pos += segs[i].length;
    legEnds.push(pos);

    if (i < segs.length - 1) {
      const ang = segs[i].bendAngle;
      const turn = Math.abs(180 - ang);
      if (turn < 0.5) {
        // Straight — not a fold
        continue;
      }
      const ba = bendAllowance(
        ang,
        part.defaultRadius,
        part.thickness,
        part.kFactor
      );
      folds.push({
        index: i,
        angle: ang,
        position: pos + ba / 2,
        allowance: ba,
      });
      pos += ba;
    }
  }

  const endHem = hemGirth(part.hemEnd);
  if (endHem > 0) {
    pos += endHem;
  }

  return {
    girth: Math.ceil(pos * 100) / 100,
    folds,
    legEnds,
  };
}

/** Sharp polyline through flange endpoints (no arc) */
export function profilePoints(part: ProfilePart): Point2[] {
  const segs = part.segments;
  if (!segs?.length) return [];
  const pts: Point2[] = [{ x: 0, y: 0 }];
  let x = 0;
  let y = 0;
  let heading = 0;
  for (let i = 0; i < segs.length; i++) {
    const len = segs[i].length;
    x += len * Math.cos(heading);
    y += len * Math.sin(heading);
    pts.push({ x, y });
    if (i < segs.length - 1) {
      const turnDeg = 180 - segs[i].bendAngle;
      heading += (turnDeg * Math.PI) / 180;
    }
  }
  return pts;
}

/**
 * Profile with circular arc fillets at bends (for 2D/3D display).
 * Uses inside radius; arcs replace the sharp corner.
 */
export function profilePointsArced(
  part: ProfilePart,
  arcSegments = 8
): Point2[] {
  const segs = part.segments;
  if (segs.length === 0) return [];
  const r = Math.max(part.defaultRadius, 0.1);
  const pts: Point2[] = [];
  let x = 0;
  let y = 0;
  let heading = 0; // radians

  pts.push({ x, y });

  for (let i = 0; i < segs.length; i++) {
    const len = segs[i].length;
    const isLast = i === segs.length - 1;
    const interior = segs[i].bendAngle;
    const turnDeg = isLast ? 0 : 180 - interior;
    const turn = (turnDeg * Math.PI) / 180;

    // Shorten leg by tangent length so arc fits
    const halfTurn = Math.abs(turn) / 2;
    // Clamp tan argument away from 90° where tan blows up
    const safeHalf = Math.min(halfTurn, Math.PI / 2 - 0.05);
    const tangent = safeHalf > 1e-6 ? r * Math.tan(safeHalf) : 0;
    const startT = i === 0 ? 0 : tangent;
    const endT = isLast ? 0 : tangent;
    const straight = Math.max(len - startT - endT, 0);

    // Approach straight
    x += straight * Math.cos(heading);
    y += straight * Math.sin(heading);
    pts.push({ x, y });

    if (!isLast && Math.abs(turnDeg) > 0.5) {
      // Arc center is offset inside the turn
      const sign = turn >= 0 ? 1 : -1;
      const nx = -Math.sin(heading) * sign;
      const ny = Math.cos(heading) * sign;
      // Tangent point is current; center = tangent point + normal * r
      // Actually after moving to tangent point of arc:
      const cx = x + nx * r;
      const cy = y + ny * r;
      const startAng = Math.atan2(y - cy, x - cx);
      for (let s = 1; s <= arcSegments; s++) {
        const a = startAng + sign * (Math.abs(turn) * s) / arcSegments;
        x = cx + r * Math.cos(a);
        y = cy + r * Math.sin(a);
        pts.push({ x, y });
      }
      heading += turn;
    }
  }

  return pts;
}

export function girth(part: ProfilePart): number {
  return developFlat(part).girth;
}

export function allBendDetails(part: ProfilePart): BendDetail[] {
  const out: BendDetail[] = [];
  for (let i = 0; i < part.segments.length - 1; i++) {
    out.push(
      bendDetails(
        part.segments[i].bendAngle,
        part.defaultRadius,
        part.thickness,
        part.kFactor,
        i
      )
    );
  }
  return out;
}

export function foldSchedule(part: ProfilePart): {
  leg: string;
  length: number;
  bendAfter: string;
  allowance: number;
  deduction: number;
  kind: 'hem' | 'leg';
  folds: number;
}[] {
  const details = allBendDetails(part);
  const rows: {
    leg: string;
    length: number;
    bendAfter: string;
    allowance: number;
    deduction: number;
    kind: 'hem' | 'leg';
    folds: number;
  }[] = [];

  if (part.hemStart.type !== 'none' && part.hemStart.length > 0) {
    rows.push({
      leg: hemLabel(part.hemStart) + ' (start)',
      length: part.hemStart.length,
      bendAfter: hemBendLabel(part.hemStart),
      allowance: 0,
      deduction: 0,
      kind: 'hem',
      folds: hemFoldCount(part.hemStart),
    });
  }

  part.segments.forEach((s, i) => {
    const d = details.find((x) => x.index === i);
    const isLast = i === part.segments.length - 1;
    const hasBend = d && Math.abs(180 - s.bendAngle) >= 0.5;
    rows.push({
      leg: s.label || String.fromCharCode(65 + i),
      length: s.length,
      bendAfter: hasBend ? `${d!.interiorAngle}°` : isLast ? '—' : '—',
      allowance: hasBend ? d!.allowance : 0,
      deduction: hasBend ? d!.deduction : 0,
      kind: 'leg',
      folds: hasBend ? 1 : 0,
    });
  });

  if (part.hemEnd.type !== 'none' && part.hemEnd.length > 0) {
    rows.push({
      leg: hemLabel(part.hemEnd) + ' (end)',
      length: part.hemEnd.length,
      bendAfter: hemBendLabel(part.hemEnd),
      allowance: 0,
      deduction: 0,
      kind: 'hem',
      folds: hemFoldCount(part.hemEnd),
    });
  }

  return rows;
}

function hemLabel(h: Hem): string {
  if (h.type === 'crush') return 'Squash fold';
  if (h.type === 'open') return 'Open hem';
  if (h.type === 'vbead') return 'V-bead';
  return 'Hem';
}

function hemBendLabel(h: Hem): string {
  if (h.type === 'crush') return '2 folds (squash)';
  if (h.type === 'open') return '2 folds';
  if (h.type === 'vbead') return '2 folds';
  return '—';
}

/** Breakdown of developed girth for the Check panel */
export function girthBreakdown(part: ProfilePart): {
  legs: number;
  hems: number;
  bendAllowance: number;
  total: number;
} {
  const legs = part.segments.reduce((s, seg) => s + seg.length, 0);
  const hems = hemGirth(part.hemStart) + hemGirth(part.hemEnd);
  const total = girth(part);
  const bendAllowance = Math.round((total - legs - hems) * 100) / 100;
  return {
    legs: Math.round(legs * 100) / 100,
    hems: Math.round(hems * 100) / 100,
    bendAllowance,
    total,
  };
}

export function foldScheduleCsv(part: ProfilePart): string {
  const rows = foldSchedule(part);
  const g = girth(part);
  const br = girthBreakdown(part);
  const lines = [
    'Item,Kind,Length_mm,Bend_after,BA_mm,BD_mm,Folds',
    ...rows.map((r) => {
      return `${r.leg},${r.kind},${r.length},${r.bendAfter},${r.allowance || ''},${r.deduction || ''},${r.folds}`;
    }),
    '',
    `Legs_mm,${br.legs}`,
    `Hems_mm,${br.hems}`,
    `Bend_allowance_mm,${br.bendAllowance}`,
    `Girth_mm,${g}`,
    `Total_folds,${totalFoldCount(part)}`,
    `Run_mm,${part.runLength}`,
    `Thickness_mm,${part.thickness}`,
    `K_factor,${part.kFactor}`,
    `Radius_mm,${part.defaultRadius}`,
  ];
  return lines.join('\n');
}

export function updateSegment(
  part: ProfilePart,
  id: string,
  patch: Partial<ProfileSegment>
): ProfilePart {
  return {
    ...part,
    segments: part.segments.map((s) => (s.id === id ? { ...s, ...patch } : s)),
  };
}

export function addSegment(part: ProfilePart, length = 40, bendAngle = 90): ProfilePart {
  const label = String.fromCharCode(65 + part.segments.length);
  return {
    ...part,
    segments: [
      ...part.segments,
      { id: crypto.randomUUID(), length, bendAngle, label },
    ],
  };
}

export function removeSegment(part: ProfilePart, id: string): ProfilePart {
  if (part.segments.length <= 1) return part;
  return {
    ...part,
    segments: part.segments.filter((s) => s.id !== id),
  };
}

export function dist(a: Point2, b: Point2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function interiorAngle(a: Point2, b: Point2, c: Point2): number {
  const v1x = a.x - b.x;
  const v1y = a.y - b.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const l1 = Math.hypot(v1x, v1y) || 1;
  const l2 = Math.hypot(v2x, v2y) || 1;
  const dot = (v1x / l1) * (v2x / l2) + (v1y / l1) * (v2y / l2);
  const clamped = Math.max(-1, Math.min(1, dot));
  return (Math.acos(clamped) * 180) / Math.PI;
}

export function segmentsFromPoints(
  pts: Point2[]
): { length: number; bendAngle: number; label: string }[] {
  if (pts.length < 2) return [];
  const segs: { length: number; bendAngle: number; label: string }[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const length = Math.round(dist(pts[i], pts[i + 1]) * 100) / 100;
    let bendAngle = 180;
    if (i < pts.length - 2) {
      bendAngle = Math.round(interiorAngle(pts[i], pts[i + 1], pts[i + 2]) * 10) / 10;
    }
    segs.push({
      length,
      bendAngle,
      label: String.fromCharCode(65 + i),
    });
  }
  return segs;
}

export function snap(v: number, grid: number): number {
  if (grid <= 0) return v;
  return Math.round(v / grid) * grid;
}

export function removeVertex(part: ProfilePart, vertexIndex: number): ProfilePart {
  const pts = profilePoints(part);
  if (pts.length <= 2) return part;
  if (vertexIndex < 0 || vertexIndex >= pts.length) return part;
  const next = pts.filter((_, i) => i !== vertexIndex);
  const built = segmentsFromPoints(next);
  return {
    ...part,
    segments: built.map((s, i) => ({
      id: part.segments[i]?.id ?? crypto.randomUUID(),
      ...s,
    })),
  };
}

export function insertVertex(part: ProfilePart, afterVertexIndex: number): ProfilePart {
  const pts = profilePoints(part);
  if (afterVertexIndex < 0 || afterVertexIndex >= pts.length - 1) return part;
  const a = pts[afterVertexIndex];
  const b = pts[afterVertexIndex + 1];
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const next = [
    ...pts.slice(0, afterVertexIndex + 1),
    mid,
    ...pts.slice(afterVertexIndex + 1),
  ];
  const built = segmentsFromPoints(next);
  return {
    ...part,
    segments: built.map((s, i) => ({
      id: part.segments[i]?.id ?? crypto.randomUUID(),
      ...s,
    })),
  };
}

export function snapAllAngles(
  part: ProfilePart,
  allowed = [45, 60, 75, 90, 105, 120, 135, 150, 180]
): ProfilePart {
  return {
    ...part,
    segments: part.segments.map((s, i) => {
      if (i === part.segments.length - 1) return { ...s, bendAngle: 180 };
      let best = allowed[0];
      let bestD = Infinity;
      for (const a of allowed) {
        const d = Math.abs(a - s.bendAngle);
        if (d < bestD) {
          bestD = d;
          best = a;
        }
      }
      return { ...s, bendAngle: best };
    }),
  };
}

export function surfaceAreaM2(part: ProfilePart): number {
  const g = girth(part);
  return (g * part.runLength) / 1e6;
}

export function massKg(part: ProfilePart, density = 7850): number {
  const area = surfaceAreaM2(part);
  const t = part.thickness / 1000;
  return Math.round(area * t * density * 1000) / 1000;
}

/** Build half-round gutter-style segments */
export function halfRoundSegments(opts: {
  diameter: number;
  segments?: number;
  backLip?: number;
  bead?: number;
}): { length: number; bendAngle: number; label: string }[] {
  const dia = opts.diameter;
  const n = Math.max(4, opts.segments ?? 8);
  const radius = dia / 2;
  const step = Math.PI / n;
  const chord = 2 * radius * Math.sin(step / 2);
  const interior = 180 - 180 / n;
  const segs: { length: number; bendAngle: number; label: string }[] = [];
  let labelIdx = 0;
  const nextLabel = () => String.fromCharCode(65 + labelIdx++);

  if (opts.bead && opts.bead > 0) {
    segs.push({ length: opts.bead, bendAngle: 90, label: nextLabel() });
  }
  for (let i = 0; i < n; i++) {
    segs.push({
      length: Math.round(chord * 100) / 100,
      bendAngle: i < n - 1 ? Math.round(interior * 10) / 10 : 90,
      label: nextLabel(),
    });
  }
  if (opts.backLip && opts.backLip > 0) {
    segs.push({ length: opts.backLip, bendAngle: 180, label: nextLabel() });
  } else if (segs.length) {
    segs[segs.length - 1].bendAngle = 180;
  }
  return segs;
}
