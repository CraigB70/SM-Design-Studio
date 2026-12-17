import { useAppStore } from '../store/useAppStore';
import { MATERIALS, matchMaterialByThickness } from '../core/profile/materials';
import { bendDetails } from '../core/profile/bends';
import { Layers } from 'lucide-react';

const COMMON_ANGLES = [45, 60, 75, 90, 105, 120, 135, 150];

export function MaterialPanel() {
  const profile = useAppStore((s) => s.profile);
  const setProfileField = useAppStore((s) => s.setProfileField);

  const applyMaterial = (id: string) => {
    const m = MATERIALS.find((x) => x.id === id);
    if (!m) return;
    setProfileField({
      materialId: m.id,
      thickness: m.thickness,
      kFactor: m.kFactor,
      defaultRadius: m.radius,
    });
  };

  const current =
    MATERIALS.find((m) => m.id === profile.materialId) ||
    matchMaterialByThickness(profile.thickness);

  return (
    <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-3">
      <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
        <Layers size={12} className="text-sky-400" />
        Material
      </h3>

      <label className="block">
        <span className="text-xs text-zinc-400">Preset</span>
        <select
          value={current?.id || ''}
          onChange={(e) => applyMaterial(e.target.value)}
          className="mt-1 w-full bg-zinc-800/80 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-sky-500/60"
        >
          <option value="" disabled>
            Custom / select…
          </option>
          {MATERIALS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>

      {current && (
        <p className="text-[10px] text-zinc-500">
          t={current.thickness} · K={current.kFactor} · R={current.radius} · $
          {current.pricePerKg}/kg · ρ={current.density}
          {current.notes ? ` · ${current.notes}` : ''}
        </p>
      )}

      <div>
        <div className="text-[10px] text-zinc-500 mb-1 uppercase tracking-wider">
          Bend table (this material)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="text-zinc-500 text-left">
                <th className="pb-1 font-medium">Angle</th>
                <th className="pb-1 font-medium text-right">BA</th>
                <th className="pb-1 font-medium text-right">BD</th>
                <th className="pb-1 font-medium text-right">OSSB</th>
              </tr>
            </thead>
            <tbody>
              {COMMON_ANGLES.map((ang) => {
                const d = bendDetails(
                  ang,
                  profile.defaultRadius,
                  profile.thickness,
                  profile.kFactor,
                  0
                );
                return (
                  <tr key={ang} className="text-zinc-300 border-t border-zinc-800">
                    <td className="py-1">{ang}°</td>
                    <td className="py-1 text-right tabular-nums">{d.allowance}</td>
                    <td className="py-1 text-right tabular-nums">{d.deduction}</td>
                    <td className="py-1 text-right tabular-nums text-zinc-500">
                      {d.outsideSetback}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[10px] text-zinc-500 mt-1.5">
          Values use current t, R, and K-factor.
        </p>
      </div>
    </section>
  );
}
