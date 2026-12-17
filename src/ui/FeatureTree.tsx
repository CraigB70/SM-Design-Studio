import { useAppStore } from '../store/useAppStore';
import { girth, massKg, totalFoldCount } from '../core/profile/geometry';
import { MATERIALS } from '../core/profile/materials';
import { tileBlankSize, tileMassKg } from '../core/tile/geometry';
import { Spline, Grid3X3 } from 'lucide-react';

export function FeatureTree() {
  const productKind = useAppStore((s) => s.productKind);
  const profile = useAppStore((s) => s.profile);
  const tile = useAppStore((s) => s.tile);
  const tileLayout = useAppStore((s) => s.tileLayout);
  const setStep = useAppStore((s) => s.setStep);

  if (productKind === 'tile') {
    const blank = tileBlankSize(tile);
    const mat = MATERIALS.find((m) => m.id === tile.materialId);
    const mass = tileMassKg(tile, mat?.density ?? 7850);
    return (
      <div className="h-full flex flex-col bg-zinc-900/90 border-r border-zinc-800">
        <div className="px-3 py-2.5 border-b border-zinc-800">
          <span className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
            Tile summary
          </span>
        </div>
        <div className="p-3 space-y-3 overflow-y-auto">
          <div className="rounded-xl bg-zinc-800/50 border border-zinc-800 p-3">
            <div className="text-sm font-medium text-zinc-100 truncate">{tile.name}</div>
            <div className="text-[11px] text-zinc-500 mt-1 space-y-0.5">
              <div className="capitalize">{tile.use}</div>
              <div>
                Module{' '}
                <span className="text-zinc-300 tabular-nums">
                  {tile.width}×{tile.height}
                </span>
              </div>
              <div>
                Steps <span className="text-zinc-300">{tile.stepCount}</span> · depth{' '}
                {tile.stepDepth}
              </div>
              <div>
                Blank{' '}
                <span className="text-sky-300 tabular-nums">
                  {blank.width}×{blank.height}
                </span>
              </div>
              <div>
                Mass ~ <span className="text-zinc-300">{mass.toFixed(2)} kg</span>
              </div>
              <div>
                Layout {tileLayout.cols}×{tileLayout.rows}
              </div>
            </div>
          </div>
          <button
            onClick={() => setStep('draw')}
            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-zinc-800/80 text-left text-sm text-zinc-300"
          >
            <Grid3X3 size={14} className="text-amber-400" />
            Module geometry
          </button>
        </div>
      </div>
    );
  }

  const g = girth(profile);
  const mat = MATERIALS.find((m) => m.id === profile.materialId);
  const mass = massKg(profile, mat?.density ?? 7850);
  const bends = totalFoldCount(profile);

  return (
    <div className="h-full flex flex-col bg-zinc-900/90 border-r border-zinc-800">
      <div className="px-3 py-2.5 border-b border-zinc-800">
        <span className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
          Summary
        </span>
      </div>
      <div className="p-3 space-y-3 overflow-y-auto">
        <div className="rounded-xl bg-zinc-800/50 border border-zinc-800 p-3">
          <div className="text-sm font-medium text-zinc-100 truncate">{profile.name}</div>
          <div className="text-[11px] text-zinc-500 mt-1 space-y-0.5">
            <div>
              Girth <span className="text-sky-300 tabular-nums">{g} mm</span>
            </div>
            <div>
              Folds <span className="text-zinc-300 tabular-nums">{bends}</span>
              <span className="text-zinc-600"> · {profile.segments.length} legs</span>
            </div>
            <div>
              Run <span className="text-zinc-300 tabular-nums">{profile.runLength} mm</span>
            </div>
            <div>
              Mass ~ <span className="text-zinc-300 tabular-nums">{mass.toFixed(2)} kg</span>
            </div>
            <div>
              t=<span className="text-zinc-300">{profile.thickness}</span>
              {mat ? ` · ${mat.name}` : ''}
            </div>
          </div>
        </div>
        <div className="space-y-0.5">
          {profile.segments.map((s, i) => (
            <button
              key={s.id}
              onClick={() => setStep('draw')}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-zinc-800/80 text-left"
            >
              <span className="text-[10px] text-zinc-600 w-4">{i + 1}</span>
              <Spline size={14} className="text-sky-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm text-zinc-200 truncate">{s.label || `Leg ${i + 1}`}</div>
                <div className="text-[10px] text-zinc-500">
                  {s.length} mm
                  {i < profile.segments.length - 1 ? ` → ${s.bendAngle}°` : ''}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
