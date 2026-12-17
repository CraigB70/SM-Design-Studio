import { useAppStore } from '../store/useAppStore';
import { flangeToOutside, outsideToFlange } from '../core/profile/dimensions';
import type { LengthMode } from '../core/profile/types';
import clsx from 'clsx';
import { sectionClass, sectionTitleClass } from './ui';

export function LengthModeToggle() {
  const profile = useAppStore((s) => s.profile);
  const setProfileField = useAppStore((s) => s.setProfileField);
  const mode: LengthMode = profile.lengthMode || 'flange';

  const setMode = (next: LengthMode) => {
    if (next === mode) return;
    // lengths stay stored as flange; only UI interpretation changes
    setProfileField({ lengthMode: next });
  };

  return (
    <div className={sectionClass}>
      <div className={sectionTitleClass}>
        Leg length mode
      </div>
      <div className="flex gap-1 p-0.5 bg-zinc-900/80 rounded-lg">
        <button
          onClick={() => setMode('flange')}
          className={clsx(
            'flex-1 py-2 rounded-md text-xs font-medium min-h-[36px]',
            mode === 'flange' ? 'bg-sky-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          Flange (to tangent)
        </button>
        <button
          onClick={() => setMode('outside')}
          className={clsx(
            'flex-1 py-2 rounded-md text-xs font-medium min-h-[36px]',
            mode === 'outside' ? 'bg-sky-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
          )}
        >
          Outside dim
        </button>
      </div>
      <p className="text-[10px] text-zinc-500 leading-snug">
        {mode === 'flange'
          ? 'Lengths are flange size to the bend tangent (mold line). Flat = legs + BA.'
          : 'Enter overall outside sizes. Flange length is computed as outside − OSSB at each bent end.'}
      </p>
      {mode === 'outside' && profile.segments.length > 0 && (
        <div className="text-[10px] text-zinc-500 space-y-0.5">
          {profile.segments.map((s, i) => (
            <div key={s.id} className="flex justify-between gap-2">
              <span>{s.label || `Leg ${i + 1}`}</span>
              <span className="tabular-nums text-zinc-400">
                outside {flangeToOutside(profile, i)} → flange {s.length}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Hook-style helper used by leg editors */
export function useLegLengthHandlers() {
  const profile = useAppStore((s) => s.profile);
  const updateSeg = useAppStore((s) => s.updateSeg);
  const mode: LengthMode = profile.lengthMode || 'flange';

  const displayLength = (index: number) => {
    if (mode === 'outside') return Math.round(flangeToOutside(profile, index) * 100) / 100;
    const L = profile.segments[index]?.length ?? 0;
    return Math.round(L * 100) / 100;
  };

  const setDisplayLength = (index: number, value: number) => {
    const seg = profile.segments[index];
    if (!seg) return;
    if (mode === 'outside') {
      const flange = outsideToFlange(profile, index, value);
      updateSeg(seg.id, { length: flange });
    } else {
      updateSeg(seg.id, { length: value });
    }
  };

  return { mode, displayLength, setDisplayLength };
}
