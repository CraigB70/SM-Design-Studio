import { useAppStore } from '../store/useAppStore';
import { Plus, Trash2 } from 'lucide-react';
import { foldSchedule, girth, massKg, surfaceAreaM2, totalFoldCount, profileBendCount, hemFoldCount, girthBreakdown } from '../core/profile/geometry';
import {
  exportFlatDxf,
  exportProfileDxf,
  exportScheduleCsv,
  downloadText,
} from '../core/profile/dxf';
import { FlatPatternPreview } from './FlatPatternPreview';
import { LibraryPanel } from './LibraryPanel';
import { HalfRoundTool } from './HalfRoundTool';
import type { Hem } from '../core/profile/types';
import { PresetsPanel } from './PresetsPanel';
import { PitchHelper } from './PitchHelper';
import { MaterialPanel } from './MaterialPanel';
import { LengthModeToggle, useLegLengthHandlers } from './LengthModeToggle';
import { MATERIALS } from '../core/profile/materials';
import { inputClass, sectionClass, sectionTitleClass, primaryBtnClass, secondaryBtnClass } from './ui';
import { JobMetaPanel } from './JobMetaPanel';
import { checkProfileLimits } from '../core/profile/limits';
import { allOutsideLengths, preserveOutsideAfterAngleChange } from '../core/profile/dimensions';

export function StepPanel() {
  const step = useAppStore((s) => s.step);
  const setStep = useAppStore((s) => s.setStep);
  const profile = useAppStore((s) => s.profile);
  const setProfileField = useAppStore((s) => s.setProfileField);
  const addSeg = useAppStore((s) => s.addSeg);
  const removeSeg = useAppStore((s) => s.removeSeg);
  const updateSeg = useAppStore((s) => s.updateSeg);
  const pushProfile = useAppStore((s) => s.pushProfile);
  const { mode: lengthMode, displayLength, setDisplayLength } = useLegLengthHandlers();

  const setHem = (which: 'hemStart' | 'hemEnd', patch: Partial<Hem>) => {
    setProfileField({ [which]: { ...profile[which], ...patch } });
  };

  return (
    <div className="h-full flex flex-col bg-zinc-900/95 border-l border-zinc-800">
      <div className="px-3 py-2.5 border-b border-zinc-800">
        <div className="text-xs font-semibold text-zinc-200 uppercase tracking-wider">
          {step === 'draw' && 'Draw profile'}
          {step === 'spec' && 'Material & run'}
          {step === 'check' && 'Flat pattern'}
          {step === 'output' && 'Export & save'}
        </div>
        <p className="text-[11px] text-zinc-500 mt-0.5">
          {step === 'draw' && 'Presets, canvas, and leg lengths.'}
          {step === 'spec' && 'Material table, thickness, run, hems.'}
          {step === 'check' && 'Girth, BA/BD, mass, flat preview.'}
          {step === 'output' && 'DXF, CSV, order sheet, library, backup.'}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {step === 'draw' && (
          <>
            <PresetsPanel />
            <PitchHelper />
            <HalfRoundTool />
            <LengthModeToggle />

            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                  Legs ({lengthMode === 'outside' ? 'outside' : 'flange'})
                </h3>
                <button
                  onClick={addSeg}
                  className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 min-h-[32px]"
                >
                  <Plus size={13} /> Add
                </button>
              </div>
              {profile.segments.length === 0 && (
                <p className="text-xs text-zinc-500 leading-relaxed px-0.5">
                  Canvas is blank. Click the grid to place points, or pick a preset above.
                </p>
              )}
              {profile.segments.map((s, i) => (
                <div
                  key={s.id}
                  className="rounded-lg bg-zinc-800/50 border border-zinc-800 p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-300">
                      {s.label || `Leg ${i + 1}`}
                    </span>
                    {profile.segments.length > 1 && (
                      <button
                        onClick={() => removeSeg(s.id)}
                        className="text-zinc-500 hover:text-red-400 p-1"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="block">
                      <span className="text-[10px] text-zinc-500">
                        {lengthMode === 'outside' ? 'Outside mm' : 'Flange mm'}
                      </span>
                      <input
                        type="number"
                        value={displayLength(i)}
                        onChange={(e) => setDisplayLength(i, Number(e.target.value))}
                        className={inputClass}
                      />
                    </label>
                    <label className="block">
                      <span className="text-[10px] text-zinc-500">Bend after °</span>
                      <input
                        type="number"
                        value={s.bendAngle}
                        disabled={i === profile.segments.length - 1}
                        onChange={(e) => {
                          const bendAngle = Number(e.target.value);
                          if (profile.lengthMode === 'outside') {
                            const outs = allOutsideLengths(profile);
                            const next = {
                              ...profile,
                              segments: profile.segments.map((seg) =>
                                seg.id === s.id ? { ...seg, bendAngle } : seg
                              ),
                            };
                            const preserved = preserveOutsideAfterAngleChange(next, outs);
                            pushProfile(preserved);
                          } else {
                            updateSeg(s.id, { bendAngle });
                          }
                        }}
                        className={
                          inputClass +
                          (i === profile.segments.length - 1 ? ' opacity-40' : '')
                        }
                      />
                    </label>
                  </div>
                  {lengthMode === 'outside' && (
                    <div className="text-[10px] text-zinc-500">
                      flange (stored): {s.length} mm
                    </div>
                  )}
                </div>
              ))}
            </section>
            <NavButtons onNext={() => setStep('spec')} nextLabel="Next: Spec" />
          </>
        )}

        {step === 'spec' && (
          <>
            <MaterialPanel />

            <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-2">
              <label className="block">
                <span className="text-xs text-zinc-400">Part name</span>
                <input
                  value={profile.name}
                  onChange={(e) => setProfileField({ name: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-xs text-zinc-400">Thickness (mm)</span>
                <input
                  type="number"
                  step="0.05"
                  value={profile.thickness}
                  onChange={(e) => {
                    const thickness = Number(e.target.value);
                    const match = MATERIALS.find(
                      (m) => Math.abs(m.thickness - thickness) < 0.01
                    );
                    setProfileField({
                      thickness,
                      materialId: match?.id,
                    });
                  }}
                  className={inputClass}
                />
              </label>
              <label className="block">
                <span className="text-xs text-zinc-400">Run length (mm)</span>
                <input
                  type="number"
                  step="10"
                  value={profile.runLength}
                  onChange={(e) => setProfileField({ runLength: Number(e.target.value) })}
                  className={inputClass}
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-xs text-zinc-400">K-Factor</span>
                  <input
                    type="number"
                    step="0.01"
                    value={profile.kFactor}
                    onChange={(e) => setProfileField({ kFactor: Number(e.target.value) })}
                    className={inputClass}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-zinc-400">Inside R mm</span>
                  <input
                    type="number"
                    step="0.1"
                    value={profile.defaultRadius}
                    onChange={(e) =>
                      setProfileField({ defaultRadius: Number(e.target.value) })
                    }
                    className={inputClass}
                  />
                </label>
              </div>
            </section>

            <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-3">
              <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                Hems
              </h3>
              {(['hemStart', 'hemEnd'] as const).map((key) => {
                const hem = profile[key];
                return (
                  <div key={key} className="space-y-1.5">
                    <span className="text-xs text-zinc-400">
                      {key === 'hemStart' ? 'Start' : 'End'} hem
                    </span>
                    <select
                      value={hem.type}
                      onChange={(e) =>
                        setHem(key, {
                          type: e.target.value as Hem['type'],
                          length: e.target.value === 'none' ? 0 : hem.length || 10,
                        })
                      }
                      className={inputClass}
                    >
                      <option value="none">None</option>
                      <option value="open">Open hem (2 folds)</option>
                      <option value="crush">Squash fold (2 folds)</option>
                      <option value="vbead">V-bead (2 folds)</option>
                    </select>
                    {hem.type !== 'none' && (
                      <input
                        type="number"
                        value={hem.length}
                        onChange={(e) => setHem(key, { length: Number(e.target.value) })}
                        className={inputClass}
                        placeholder="Length mm"
                      />
                    )}
                  </div>
                );
              })}
            </section>
            <NavButtons
              onBack={() => setStep('draw')}
              onNext={() => setStep('check')}
              nextLabel="Next: Check"
            />
          </>
        )}

        {step === 'check' && (
          <>
            <GirthCard />
            <LimitsCard />
            <FlatPatternPreview />
            <ScheduleTable />
            <JobMetaPanel />
            <NavButtons
              onBack={() => setStep('spec')}
              onNext={() => setStep('output')}
              nextLabel="Next: Output"
            />
          </>
        )}

        {step === 'output' && (
          <>
            <ExportActions />
            <LibraryPanel />
            <NavButtons onBack={() => setStep('check')} />
          </>
        )}
      </div>
    </div>
  );
}

function GirthCard() {
  const profile = useAppStore((s) => s.profile);
  const br = girthBreakdown(profile);
  const area = surfaceAreaM2(profile);
  const mat = MATERIALS.find((m) => m.id === profile.materialId);
  const mass = massKg(profile, mat?.density ?? 7850);
  const profileBends = profileBendCount(profile);
  const hemFolds = hemFoldCount(profile.hemStart) + hemFoldCount(profile.hemEnd);
  const totalFolds = totalFoldCount(profile);
  return (
    <div className="rounded-xl bg-sky-950/40 border border-sky-900/50 p-3 space-y-2">
      <div>
        <div className="text-[11px] text-sky-400/80 uppercase tracking-wider font-semibold">
          Developed girth
        </div>
        <div className="text-2xl font-semibold text-sky-100 tabular-nums mt-1">{br.total} mm</div>
      </div>
      <div className="text-[11px] text-zinc-400 space-y-0.5 tabular-nums">
        <div className="flex justify-between gap-2">
          <span>Legs</span>
          <span className="text-zinc-200">{br.legs} mm</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Squash / hems</span>
          <span className="text-zinc-200">{br.hems} mm</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Bend allowance</span>
          <span className="text-zinc-200">{br.bendAllowance} mm</span>
        </div>
        <div className="flex justify-between gap-2 border-t border-sky-900/40 pt-0.5 font-medium">
          <span className="text-sky-300/90">Total girth</span>
          <span className="text-sky-100">{br.total} mm</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs text-zinc-400 pt-1">
        <div>
          Folds <span className="text-zinc-200 tabular-nums">{totalFolds}</span>
          <span className="text-zinc-600"> total</span>
        </div>
        <div>
          Run <span className="text-zinc-200 tabular-nums">{profile.runLength} mm</span>
        </div>
        <div>
          Profile <span className="text-zinc-200 tabular-nums">{profileBends}</span>
          {hemFolds > 0 && (
            <span className="text-zinc-500"> + hem {hemFolds}</span>
          )}
        </div>
        <div>
          Mass ~ <span className="text-zinc-200 tabular-nums">{mass.toFixed(2)} kg</span>
        </div>
      </div>
      <p className="text-[10px] text-zinc-500">
        Example: 10 mm squash + 100 + 150 + 30 = 290 mm (+ BA). Squash = 2 folds.
        Density {mat?.density ?? 7850} kg/m³{mat ? ` (${mat.name})` : ''}.
      </p>
    </div>
  );
}

function ScheduleTable() {
  const profile = useAppStore((s) => s.profile);
  const schedule = foldSchedule(profile);
  const totalFolds = totalFoldCount(profile);
  return (
    <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3">
      <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
        Fold schedule
      </h3>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-zinc-500 text-left">
            <th className="pb-1 font-medium">Item</th>
            <th className="pb-1 font-medium">Len</th>
            <th className="pb-1 font-medium">Bend</th>
            <th className="pb-1 font-medium text-right">Folds</th>
            <th className="pb-1 font-medium text-right">BA</th>
          </tr>
        </thead>
        <tbody>
          {schedule.map((row, i) => (
            <tr
              key={`${row.leg}-${i}`}
              className={
                row.kind === 'hem'
                  ? 'text-amber-200/90 border-t border-zinc-800'
                  : 'text-zinc-300 border-t border-zinc-800'
              }
            >
              <td className="py-1.5">{row.leg}</td>
              <td className="py-1.5 tabular-nums">{row.length}</td>
              <td className="py-1.5">{row.bendAfter}</td>
              <td className="py-1.5 text-right tabular-nums">
                {row.folds || '—'}
              </td>
              <td className="py-1.5 text-right tabular-nums text-zinc-400">
                {row.allowance || '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[10px] text-zinc-500 mt-2 leading-snug">
        Total folds: {totalFolds}. Squash fold length adds to girth (e.g. 10+100+150+30=290 + BA).
        BA = bend allowance at profile corners.
      </p>
    </section>
  );
}

function ExportActions() {
  const profile = useAppStore((s) => s.profile);
  const safeName = profile.name.replace(/\s+/g, '_');
  return (
    <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-1.5">
      <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-2">
        Files
      </h3>
      <button
        onClick={() => downloadText(`${safeName}_flat.dxf`, exportFlatDxf(profile))}
        className={primaryBtnClass}
      >
        Export Flat DXF
      </button>
      <button
        onClick={() => downloadText(`${safeName}_profile.dxf`, exportProfileDxf(profile))}
        className={secondaryBtnClass}
      >
        Export Profile DXF
      </button>
      <button
        onClick={() =>
          downloadText(`${safeName}_schedule.csv`, exportScheduleCsv(profile), 'text/csv')
        }
        className={secondaryBtnClass}
      >
        Export Fold Schedule CSV
      </button>
    </section>
  );
}

function LimitsCard() {
  const profile = useAppStore((s) => s.profile);
  const warnings = checkProfileLimits(profile);
  if (!warnings.length) {
    return (
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/40 px-3 py-2 text-[11px] text-zinc-500">
        No length / girth warnings.
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-amber-900/40 bg-amber-950/20 p-3 space-y-1">
      <div className="text-[11px] font-semibold text-amber-400/90 uppercase tracking-wider">
        Checks
      </div>
      {warnings.map((w, i) => (
        <p
          key={i}
          className={
            w.level === 'warn' ? 'text-xs text-amber-200' : 'text-xs text-zinc-400'
          }
        >
          {w.message}
        </p>
      ))}
    </div>
  );
}

function NavButtons({
  onBack,
  onNext,
  nextLabel,
}: {
  onBack?: () => void;
  onNext?: () => void;
  nextLabel?: string;
}) {
  return (
    <div className="flex gap-2 pt-1 sticky bottom-0 bg-zinc-900/95 pb-1">
      {onBack && (
        <button
          onClick={onBack}
          className="flex-1 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm min-h-[40px] transition"
        >
          Back
        </button>
      )}
      {onNext && (
        <button
          onClick={onNext}
          className="flex-1 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm font-medium min-h-[40px] transition shadow-sm shadow-sky-900/30"
        >
          {nextLabel || 'Next'}
        </button>
      )}
    </div>
  );
}
