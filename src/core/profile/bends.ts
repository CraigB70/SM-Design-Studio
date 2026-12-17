/**
 * Standard sheet-metal bend formulas (metric, degrees).
 * Segment lengths in this app are treated as flange lengths to the
 * bend tangent / mold line. Flat pattern inserts bend allowance between legs.
 */

export function turnAngle(interiorDeg: number): number {
  return Math.abs(180 - interiorDeg);
}

/** Bend allowance (neutral axis arc length) */
export function bendAllowance(
  interiorDeg: number,
  radius: number,
  thickness: number,
  kFactor: number
): number {
  const turn = turnAngle(interiorDeg);
  if (turn < 0.5) return 0;
  const theta = (turn * Math.PI) / 180;
  return theta * (radius + kFactor * thickness);
}

/** Bend deduction: 2 * OSSB - BA  (for outside dimension → flat) */
export function bendDeduction(
  interiorDeg: number,
  radius: number,
  thickness: number,
  kFactor: number
): number {
  const ba = bendAllowance(interiorDeg, radius, thickness, kFactor);
  const ossb = outsideSetback(interiorDeg, radius, thickness);
  return 2 * ossb - ba;
}

/** Outside setback from mold line to outside face corner */
export function outsideSetback(
  interiorDeg: number,
  radius: number,
  thickness: number
): number {
  const turn = turnAngle(interiorDeg);
  if (turn < 0.5) return 0;
  const half = ((turn / 2) * Math.PI) / 180;
  return Math.tan(half) * (radius + thickness);
}

/** Inside setback */
export function insideSetback(interiorDeg: number, radius: number): number {
  const turn = turnAngle(interiorDeg);
  if (turn < 0.5) return 0;
  const half = ((turn / 2) * Math.PI) / 180;
  return Math.tan(half) * radius;
}

export interface BendDetail {
  index: number;
  interiorAngle: number;
  turnAngle: number;
  allowance: number;
  deduction: number;
  outsideSetback: number;
  insideSetback: number;
  radius: number;
}

export function bendDetails(
  interiorDeg: number,
  radius: number,
  thickness: number,
  kFactor: number,
  index: number
): BendDetail {
  return {
    index,
    interiorAngle: interiorDeg,
    turnAngle: turnAngle(interiorDeg),
    allowance: round2(bendAllowance(interiorDeg, radius, thickness, kFactor)),
    deduction: round2(bendDeduction(interiorDeg, radius, thickness, kFactor)),
    outsideSetback: round2(outsideSetback(interiorDeg, radius, thickness)),
    insideSetback: round2(insideSetback(interiorDeg, radius)),
    radius,
  };
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
