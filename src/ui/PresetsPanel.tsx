import { useAppStore } from '../store/useAppStore';
import { PRESETS } from '../core/profile/presets';
import { LayoutTemplate } from 'lucide-react';

const groups = [
  { id: 'flashing', label: 'Flashings' },
  { id: 'gutter', label: 'Gutters' },
  { id: 'capping', label: 'Cappings' },
] as const;

export function PresetsPanel() {
  const replaceProfile = useAppStore((s) => s.replaceProfile);

  return (
    <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-3">
      <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
        <LayoutTemplate size={12} className="text-sky-400" />
        Start from preset
      </h3>
      {groups.map((g) => {
        const items = PRESETS.filter((p) => p.group === g.id);
        if (!items.length) return null;
        return (
          <div key={g.id}>
            <div className="text-[10px] text-zinc-500 mb-1">{g.label}</div>
            <div className="grid grid-cols-1 gap-1">
              {items.map((p) => (
                <button
                  key={p.id}
                  onClick={() => replaceProfile(p.build())}
                  className="text-left px-2.5 py-2 rounded-lg bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 transition"
                >
                  <div className="text-sm text-zinc-100">{p.name}</div>
                  <div className="text-[10px] text-zinc-500">{p.description}</div>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
