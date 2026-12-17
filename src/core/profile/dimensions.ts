/**
 * Outside vs flange (mold-line / tangent) length conversion.
 */

import type { ProfilePart } from './types';
import { outsideSetback } from './bends';

function ossbForBend(part: ProfilePart, segmentIndex: number): number {
  if (segmentIndex < 0 || segmentIndex >= part.segments.length - 1) return 0;
  const ang = part.segments[segmentIndex].bendAngle;
  if (Math.abs(180 - ang) < 0.5) return 0;
  return outsideSetback(ang, part.defaultRadius, part.thickness);
}

function startOssb(part: ProfilePart, legIndex: number): number {
  if (legIndex <= 0) return 0;
  return ossbForBend(part, legIndex - 1);
}

function endOssb(part: ProfilePart, legIndex: number): number {
  if (legIndex >= part.segments.length - 1) return 0;
  return ossbForBend(part, legIndex);
}

export function flangeToOutside(part: ProfilePart, legIndex: number): number {
  const leg = part.segments[legIndex];
  if (!leg) return 0;
  const outside = leg.length + startOssb(part, legIndex) + endOssb(part, legIndex);
  return Math.round(outside * 100) / 100;
}

export function outsideToFlange(
  part: ProfilePart,
  legIndex: number,
  outsideLen: number
): number {
  const deduct = startOssb(part, legIndex) + endOssb(part, legIndex);
  const flange = Math.max(outsideLen - deduct, 0.1);
  return Math.round(flange * 100) / 100;
}

export function allOutsideLengths(part: ProfilePart): number[] {
  return part.segments.map((_, i) => flangeToOutside(part, i));
}

/**
 * After a bend-angle change in outside mode, recompute flange lengths
 * so previously displayed outside sizes stay the same.
 */
export function preserveOutsideAfterAngleChange(
  part: ProfilePart,
  previousOutside: number[]
): ProfilePart {
  if (part.lengthMode !== 'outside') return part;
  const segments = part.segments.map((s, i) => {
    const target = previousOutside[i];
    if (target == null || !Number.isFinite(target)) return s;
    // Build a temp part with new angles but old flanges to compute OSSB, then set flange
    const flange = outsideToFlange(part, i, target);
    return { ...s, length: flange };
  });
  // Iterate twice — OSSB depends on angles only, not flange, so one pass is enough
  return { ...part, segments };
}
