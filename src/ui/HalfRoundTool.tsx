import { useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import { halfRoundSegments } from '../core/profile/geometry';
import { createEmptyProfile } from '../core/profile/types';
import { Circle } from 'lucide-react';

export function HalfRoundTool() {
  const replaceProfile = useAppStore((s) => s.replaceProfile);
  const [diameter, setDiameter] = useState(150);
  const [backLip, setBackLip] = useState(25);
  const [bead, setBead] = useState(10);
  const [segs, setSegs] = useState(8);

  const inputClass =
    'mt-1 w-full bg-zinc-800/80 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-sky-500/60';

  const create = () => {
    const built = halfRoundSegments({
      diameter,
      segments: segs,
      backLip,
      bead,
    });
    const part = createEmptyProfile(`Half-round Ø${diameter}`);
    part.segments = built.map((s) => ({
      id: crypto.randomUUID(),
      ...s,
    }));
    part.thickness = 0.55;
    part.runLength = 2400;
    part.notes = `Half-round gutter approx Ø${diameter} mm, ${segs} facets`;
    replaceProfile(part);
  };

  return (
    <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-2">
      <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
        <Circle size={12} className="text-sky-400" />
        Half-round gutter
      </h3>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-xs text-zinc-400">Diameter mm</span>
          <input
            type="number"
            value={diameter}
            onChange={(e) => setDiameter(Number(e.target.value))}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-xs text-zinc-400">Facets</span>
          <input
            type="number"
            min={4}
            max={24}
            value={segs}
            onChange={(e) => setSegs(Number(e.target.value))}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-xs text-zinc-400">Bead mm</span>
          <input
            type="number"
            value={bead}
            onChange={(e) => setBead(Number(e.target.value))}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-xs text-zinc-400">Back lip mm</span>
          <input
            type="number"
            value={backLip}
            onChange={(e) => setBackLip(Number(e.target.value))}
            className={inputClass}
          />
        </label>
      </div>
      <button
        onClick={create}
        className="w-full flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium py-2.5 rounded-lg min-h-[40px]"
      >
        Create half-round profile
      </button>
      <p className="text-[10px] text-zinc-500 leading-snug">
        Approximates the curve with straight facets (brake-friendly). Adjust facets for smoother curves.
      </p>
    </section>
  );
}
