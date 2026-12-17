import { useAppStore } from '../store/useAppStore';
import { TILE_PRESETS } from '../core/tile/presets';
import { tileBlankSize, tileMassKg, tileFlatDxf, tileExposure, tileLayoutCoverage } from '../core/tile/geometry';
import { MATERIALS } from '../core/profile/materials';
import { downloadText } from '../core/profile/dxf';
import { LayoutTemplate } from 'lucide-react';

const inputClass =
  'mt-1 w-full bg-zinc-800/80 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-sm text-zinc-100 focus:outline-none focus:ring-2 focus:ring-sky-500/60';

export function TilePanel() {
  const step = useAppStore((s) => s.step);
  const setStep = useAppStore((s) => s.setStep);
  const tile = useAppStore((s) => s.tile);
  const tileLayout = useAppStore((s) => s.tileLayout);
  const setTileField = useAppStore((s) => s.setTileField);
  const setTileLayout = useAppStore((s) => s.setTileLayout);
  const replaceTile = useAppStore((s) => s.replaceTile);

  const blank = tileBlankSize(tile);
  const exp = tileExposure(tile);
  const cover = tileLayoutCoverage(tile, tileLayout);
  const mat = MATERIALS.find((m) => m.id === tile.materialId);
  const mass = tileMassKg(tile, mat?.density ?? 7850);

  return (
    <div className="h-full flex flex-col bg-zinc-900/95 border-l border-zinc-800">
      <div className="px-3 py-2.5 border-b border-zinc-800">
        <div className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
          {step === 'draw' && 'Tile module'}
          {step === 'spec' && 'Material & interlock'}
          {step === 'check' && 'Blank & layout'}
          {step === 'output' && 'Export'}
        </div>
        <p className="text-[11px] text-zinc-500 mt-0.5">
          Custom roof / cladding shingle panel
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {step === 'draw' && (
          <>
            <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-2">
              <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <LayoutTemplate size={12} className="text-sky-400" />
                Presets
              </h3>
              {(['roof', 'cladding'] as const).map((use) => (
                <div key={use}>
                  <div className="text-[10px] text-zinc-500 mb-1 capitalize">{use}</div>
                  <div className="space-y-1">
                    {TILE_PRESETS.filter((p) => p.use === use).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => replaceTile(p.build())}
                        className="w-full text-left px-2.5 py-2 rounded-lg bg-zinc-900/60 hover:bg-zinc-800 border border-zinc-800"
                      >
                        <div className="text-sm text-zinc-100">{p.name}</div>
                        <div className="text-[10px] text-zinc-500">{p.description}</div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </section>

            <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-2">
              <label className="block">
                <span className="text-xs text-zinc-400">Name</span>
                <input
                  value={tile.name}
                  onChange={(e) => setTileField({ name: e.target.value })}
                  className={inputClass}
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-xs text-zinc-400">Width mm</span>
                  <input
                    type="number"
                    value={tile.width}
                    onChange={(e) => setTileField({ width: Number(e.target.value) })}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-zinc-400">Height mm</span>
                  <input
                    type="number"
                    value={tile.height}
                    onChange={(e) => setTileField({ height: Number(e.target.value) })}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-zinc-400">Steps</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={tile.stepCount}
                    onChange={(e) => setTileField({ stepCount: Number(e.target.value) })}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-zinc-400">Step depth mm</span>
                  <input
                    type="number"
                    value={tile.stepDepth}
                    onChange={(e) => setTileField({ stepDepth: Number(e.target.value) })}
                    className={inputClass}
                  />
                </label>
              </div>
            </section>
            <Nav onNext={() => setStep('spec')} next="Next: Spec" />
          </>
        )}

        {step === 'spec' && (
          <>
            <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-2">
              <label className="block">
                <span className="text-xs text-zinc-400">Use</span>
                <select
                  value={tile.use}
                  onChange={(e) =>
                    setTileField({ use: e.target.value as 'roof' | 'cladding' })
                  }
                  className={inputClass}
                >
                  <option value="roof">Roof</option>
                  <option value="cladding">Cladding</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs text-zinc-400">Thickness mm</span>
                <input
                  type="number"
                  step="0.05"
                  value={tile.thickness}
                  onChange={(e) => setTileField({ thickness: Number(e.target.value) })}
                  className={inputClass}
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-xs text-zinc-400">Underlap mm</span>
                  <input
                    type="number"
                    value={tile.interlock.underlap}
                    onChange={(e) =>
                      setTileField({
                        interlock: { ...tile.interlock, underlap: Number(e.target.value) },
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-zinc-400">Overlap mm</span>
                  <input
                    type="number"
                    value={tile.interlock.overlap}
                    onChange={(e) =>
                      setTileField({
                        interlock: { ...tile.interlock, overlap: Number(e.target.value) },
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-zinc-400">Interlock upstand</span>
                  <input
                    type="number"
                    value={tile.interlock.upstand}
                    onChange={(e) =>
                      setTileField({
                        interlock: { ...tile.interlock, upstand: Number(e.target.value) },
                      })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-zinc-400">Head lap mm</span>
                  <input
                    type="number"
                    value={tile.headLap}
                    onChange={(e) => setTileField({ headLap: Number(e.target.value) })}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-zinc-400">Drip mm</span>
                  <input
                    type="number"
                    value={tile.drip}
                    onChange={(e) => setTileField({ drip: Number(e.target.value) })}
                    className={inputClass}
                  />
                </label>
              </div>
            </section>
            <Nav onBack={() => setStep('draw')} onNext={() => setStep('check')} next="Next: Check" />
          </>
        )}

        {step === 'check' && (
          <>
            <div className="rounded-xl bg-sky-950/40 border border-sky-900/50 p-3 space-y-1">
              <div className="text-[11px] text-sky-400/80 uppercase tracking-wider font-semibold">
                Flat blank (est.)
              </div>
              <div className="text-lg text-sky-100 tabular-nums">
                {blank.width} × {blank.height} mm
              </div>
              <div className="text-xs text-zinc-400">
                Area {blank.areaM2.toFixed(3)} m² · Mass ~ {mass.toFixed(2)} kg
              </div>
              <div className="text-xs text-zinc-400 pt-1">
                Cover (exposure){' '}
                <span className="text-zinc-200 tabular-nums">
                  {exp.width} × {exp.height} mm
                </span>
              </div>
              <div className="text-xs text-zinc-400">
                Layout {cover.tiles} tiles · coverage ~{' '}
                <span className="text-zinc-200">{cover.coverM2} m²</span>
              </div>
            </div>

            <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-2">
              <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                Multi-panel layout
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-xs text-zinc-400">Columns</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={tileLayout.cols}
                    onChange={(e) => setTileLayout({ cols: Number(e.target.value) })}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-zinc-400">Rows</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={tileLayout.rows}
                    onChange={(e) => setTileLayout({ rows: Number(e.target.value) })}
                    className={inputClass}
                  />
                </label>
              </div>
              <p className="text-[10px] text-zinc-500">
                Preview uses cover width/height (module minus underlap / head lap).
              </p>
            </section>
            <Nav onBack={() => setStep('spec')} onNext={() => setStep('output')} next="Next: Output" />
          </>
        )}

        {step === 'output' && (
          <>
            <button
              onClick={() =>
                downloadText(
                  `${tile.name.replace(/\s+/g, '_')}_blank.dxf`,
                  tileFlatDxf(tile)
                )
              }
              className="w-full bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium py-2.5 rounded-lg min-h-[40px]"
            >
              Export blank DXF
            </button>
            <p className="text-[10px] text-zinc-500">
              Rectangle blank with interlock guide lines. Formed 3D is approximate.
            </p>
            <Nav onBack={() => setStep('check')} />
          </>
        )}
      </div>
    </div>
  );
}

function Nav({
  onBack,
  onNext,
  next,
}: {
  onBack?: () => void;
  onNext?: () => void;
  next?: string;
}) {
  return (
    <div className="flex gap-2 pt-2">
      {onBack && (
        <button
          onClick={onBack}
          className="flex-1 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm min-h-[40px]"
        >
          Back
        </button>
      )}
      {onNext && (
        <button
          onClick={onNext}
          className="flex-1 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium min-h-[40px]"
        >
          {next || 'Next'}
        </button>
      )}
    </div>
  );
}
