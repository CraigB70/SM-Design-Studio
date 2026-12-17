import type { Point2 } from './geometry';
import { segmentsFromPoints } from './geometry';
import type { ProfilePart } from './types';
import { createEmptyProfile } from './types';

/** Very small DXF reader: collects LINE and LWPOLYLINE vertices in XY */
export function parseDxfPolylines(text: string): Point2[][] {
  const lines = text.split(/\r?\n/);
  const polylines: Point2[][] = [];
  let i = 0;

  const readPair = (): { code: number; value: string } | null => {
    while (i < lines.length) {
      const codeStr = lines[i++]?.trim();
      if (codeStr === undefined) return null;
      const value = lines[i++] ?? '';
      const code = parseInt(codeStr, 10);
      if (Number.isNaN(code)) continue;
      return { code, value: value.trim() };
    }
    return null;
  };

  while (i < lines.length) {
    const pair = readPair();
    if (!pair) break;

    if (pair.code === 0 && pair.value === 'LINE') {
      let x1 = 0,
        y1 = 0,
        x2 = 0,
        y2 = 0;
      while (i < lines.length) {
        const p = readPair();
        if (!p) break;
        if (p.code === 0) {
          i -= 2; // reprocess entity type
          break;
        }
        if (p.code === 10) x1 = parseFloat(p.value);
        if (p.code === 20) y1 = parseFloat(p.value);
        if (p.code === 11) x2 = parseFloat(p.value);
        if (p.code === 21) y2 = parseFloat(p.value);
      }
      polylines.push([
        { x: x1, y: y1 },
        { x: x2, y: y2 },
      ]);
    }

    if (pair.code === 0 && (pair.value === 'LWPOLYLINE' || pair.value === 'POLYLINE')) {
      const pts: Point2[] = [];
      let x = 0;
      let y = 0;
      let hasX = false;
      while (i < lines.length) {
        const p = readPair();
        if (!p) break;
        if (p.code === 0) {
          i -= 2;
          break;
        }
        if (p.code === 10) {
          x = parseFloat(p.value);
          hasX = true;
        }
        if (p.code === 20 && hasX) {
          y = parseFloat(p.value);
          pts.push({ x, y });
          hasX = false;
        }
      }
      if (pts.length >= 2) polylines.push(pts);
    }
  }

  return polylines;
}

/** Merge connected LINE segments into longer chains where endpoints meet */
function mergeLines(segments: Point2[][], tol = 0.5): Point2[][] {
  if (segments.length === 0) return [];
  const used = new Set<number>();
  const chains: Point2[][] = [];

  const near = (a: Point2, b: Point2) => Math.hypot(a.x - b.x, a.y - b.y) <= tol;

  for (let s = 0; s < segments.length; s++) {
    if (used.has(s)) continue;
    used.add(s);
    let chain = [...segments[s]];
    let grew = true;
    while (grew) {
      grew = false;
      for (let j = 0; j < segments.length; j++) {
        if (used.has(j)) continue;
        const seg = segments[j];
        const head = chain[0];
        const tail = chain[chain.length - 1];
        if (near(tail, seg[0])) {
          chain = [...chain, ...seg.slice(1)];
          used.add(j);
          grew = true;
        } else if (near(tail, seg[seg.length - 1])) {
          chain = [...chain, ...[...seg].reverse().slice(1)];
          used.add(j);
          grew = true;
        } else if (near(head, seg[seg.length - 1])) {
          chain = [...seg.slice(0, -1), ...chain];
          used.add(j);
          grew = true;
        } else if (near(head, seg[0])) {
          chain = [...[...seg].reverse().slice(0, -1), ...chain];
          used.add(j);
          grew = true;
        }
      }
    }
    if (chain.length >= 2) chains.push(chain);
  }
  return chains;
}

/** Import DXF text into a ProfilePart (uses longest chain found) */
export function profileFromDxf(text: string, name = 'Imported DXF'): ProfilePart | null {
  const raw = parseDxfPolylines(text);
  if (raw.length === 0) return null;

  const chains = mergeLines(raw);
  if (chains.length === 0) return null;

  // Pick the chain with the most points / length
  let best = chains[0];
  let bestScore = 0;
  for (const c of chains) {
    let len = 0;
    for (let i = 0; i < c.length - 1; i++) {
      len += Math.hypot(c[i + 1].x - c[i].x, c[i + 1].y - c[i].y);
    }
    const score = len + c.length;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  // Normalize: move start to origin
  const ox = best[0].x;
  const oy = best[0].y;
  const pts = best.map((p) => ({ x: p.x - ox, y: p.y - oy }));

  const built = segmentsFromPoints(pts);
  if (built.length === 0) return null;

  const part = createEmptyProfile(name);
  part.segments = built.map((s) => ({
    id: crypto.randomUUID(),
    ...s,
  }));
  return part;
}
