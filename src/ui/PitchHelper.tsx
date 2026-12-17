import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { pitchToApronInterior, pitchToValleyInterior } from '../core/profile/presets';
import { Triangle } from 'lucide-react';

export function PitchHelper() {
  const profile = useAppStore((s) => s.profile);
  const pushProfile = useAppStore((s) => s.pushProfile);
  const [pitch, setPitch] = useState(22.5);
  const [mode, setMode] = useState<'apron' | 'valley'>('apron');

  const apronAng = pitchToApronInterior(pitch);
  const valleyAng = pitchToValleyInterior(pitch);

  const apply = () => {
    if (profile.segments.length < 2) return;
    const angle = mode === 'apron' ? apronAng : valleyAng;
    // Apply to first bend (common for apron upstand→pan or valley trough)
    const targetIndex = mode === 'valley' ? Math.min(1, profile.segments.length - 2) : 0;
    const segments = profile.segments.map((s, i) =>
      i === targetIndex ? { ...s, bendAngle: angle } : s
    );
    const note = `Pitch ${pitch}° → ${mode} bend ${angle}°`;
    const prev = (profile.notes || '').replace(/\s*\|?\s*Pitch [\d.]+°.*/g, '').trim();
    pushProfile({
      ...profile,
      segments,
      notes: prev ? `${prev} | ${note}` : note,
    });
  };

  const inputClass =
    'mt-1 w-full bg-zinc-800/80 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-sky-500/60';

  return (
    <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-2">
      <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
        <Triangle size={12} className="text-amber-400" />
        Roof pitch helper
      </h3>
      <label className="block">
        <span className="text-xs text-zinc-400">Roof pitch (° from horizontal)</span>
        <input
          type="number"
          step="0.5"
          value={pitch}
          onChange={(e) => setPitch(Number(e.target.value))}
          className={inputClass}
        />
      </label>
      <div className="flex gap-1">
        <button
          onClick={() => setMode('apron')}
          className={`flex-1 py-1.5 rounded-lg text-xs ${
            mode === 'apron' ? 'bg-amber-600 text-white' : 'bg-zinc-800 text-zinc-400'
          }`}
        >
          Apron {apronAng}°
        </button>
        <button
          onClick={() => setMode('valley')}
          className={`flex-1 py-1.5 rounded-lg text-xs ${
            mode === 'valley' ? 'bg-amber-600 text-white' : 'bg-zinc-800 text-zinc-400'
          }`}
        >
          Valley {valleyAng}°
        </button>
      </div>
      <p className="text-[10px] text-zinc-500 leading-snug">
        Apron: interior = 90° + pitch. Valley: interior = 180° − 2×pitch (equal pitches).
      </p>
      <button
        onClick={apply}
        className="w-full bg-zinc-700 hover:bg-zinc-600 text-sm py-2 rounded-lg min-h-[36px]"
      >
        Apply to profile bend
      </button>
    </section>
  );
}
