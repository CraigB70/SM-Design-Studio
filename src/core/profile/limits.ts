import type { ProfilePart } from './types';
import { girth } from './geometry';
import { outsideSetback } from './bends';

export interface LimitWarning {
  level: 'warn' | 'info';
  message: string;
}

const MIN_FLANGE = 12; // mm practical min on many brakes
const MAX_GIRTH = 1250; // mm — adjust to your machine
const MIN_HEM = 6;

export function checkProfileLimits(part: ProfilePart): LimitWarning[] {
  const out: LimitWarning[] = [];
  const g = girth(part);

  if (g > MAX_GIRTH) {
    out.push({
      level: 'warn',
      message: `Girth ${g} mm exceeds typical max ${MAX_GIRTH} mm — check brake capacity.`,
    });
  }

  part.segments.forEach((s, i) => {
    if (s.length < MIN_FLANGE) {
      out.push({
        level: 'warn',
        message: `Leg “${s.label || i + 1}” is ${s.length} mm — below ${MIN_FLANGE} mm minimum flange.`,
      });
    }
    // Flange shorter than OSSB at both ends is physically awkward
    if (i < part.segments.length - 1) {
      const ossb = outsideSetback(s.bendAngle, part.defaultRadius, part.thickness);
      if (s.length < ossb + 2 && Math.abs(180 - s.bendAngle) > 0.5) {
        out.push({
          level: 'info',
          message: `Leg “${s.label || i + 1}” may be short vs setback (~${ossb.toFixed(1)} mm) at the bend.`,
        });
      }
    }
  });

  for (const which of ['hemStart', 'hemEnd'] as const) {
    const h = part[which];
    if (h.type !== 'none' && h.length > 0 && h.length < MIN_HEM) {
      out.push({
        level: 'warn',
        message: `${which === 'hemStart' ? 'Start' : 'End'} hem ${h.length} mm is under ${MIN_HEM} mm.`,
      });
    }
  }

  if (part.runLength < 50) {
    out.push({ level: 'warn', message: `Run length ${part.runLength} mm is very short.` });
  }

  return out;
}
