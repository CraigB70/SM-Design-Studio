import { useMemo, useState } from 'react';
import { X, Download, Ruler, Waves, ArrowLeftRight } from 'lucide-react';

type Kind = 'rainhead' | 'downpipe' | 'offset' | 'elbow';
type Shape = 'rectangular' | 'round';
type Inputs = { width: number; depth: number; height: number; diameter: number; offset: number; angle: number; radius: number; length: number; seam: number; qty: number };
const defaults: Record<Kind, Inputs> = {
  rainhead: { width: 300, depth: 250, height: 350, diameter: 100, offset: 0, angle: 90, radius: 150, length: 350, seam: 20, qty: 1 },
  downpipe: { width: 100, depth: 100, height: 0, diameter: 100, offset: 0, angle: 90, radius: 150, length: 3000, seam: 20, qty: 1 },
  offset: { width: 100, depth: 100, height: 0, diameter: 100, offset: 300, angle: 45, radius: 150, length: 0, seam: 20, qty: 1 },
  elbow: { width: 100, depth: 100, height: 0, diameter: 100, offset: 0, angle: 90, radius: 150, length: 0, seam: 20, qty: 1 },
};
const titles: Record<Kind, string> = { rainhead: 'Rainhead', downpipe: 'Downpipe', offset: 'Downpipe offset', elbow: 'Downpipe elbow' };
const n = (v: number) => Number.isFinite(v) ? Math.max(0, v) : 0;
const fmt = (v: number) => Number.isFinite(v) ? v.toFixed(1) : '—';

export function RainwaterFittingsStudio({ onClose }: { onClose: () => void }) {
  const [kind, setKind] = useState<Kind>('rainhead');
  const [shape, setShape] = useState<Shape>('rectangular');
  const [v, setV] = useState<Inputs>(defaults.rainhead);
  const [thickness, setThickness] = useState(0.55);
  const [material, setMaterial] = useState('Pre-painted steel');
  const update = (key: keyof Inputs, value: string) => setV(old => ({ ...old, [key]: n(Number(value)) }));
  const setKindSafe = (k: Kind) => { setKind(k); setV(defaults[k]); };

  const calc = useMemo(() => {
    const perimeter = shape === 'round' ? Math.PI * v.diameter : 2 * (v.width + v.depth);
    const blankWidth = perimeter + v.seam;
    const angleRad = Math.min(179, v.angle) * Math.PI / 180;
    const centreline = kind === 'offset' && angleRad > 0 ? v.offset / Math.sin(angleRad) : kind === 'elbow' ? v.radius * angleRad : v.length;
    const rainheadArea = (2 * (v.width + v.depth) * v.height + v.width * v.depth) / 1_000_000;
    const tubeArea = blankWidth * centreline / 1_000_000;
    const areaEach = kind === 'rainhead' ? rainheadArea + (v.width + v.depth) * v.seam / 1_000_000 : tubeArea;
    const mass = areaEach * v.qty * thickness * 7.85;
    const method = kind === 'rainhead'
      ? 'Simplified rectangular body surface-area estimate; top/bottom transitions, outlet collar, corner seams and mitres are excluded.'
      : kind === 'offset'
        ? 'Offset centreline estimate = offset / sin(angle); fitting development is represented by perimeter × centreline length, excluding mitres and transition geometry.'
        : kind === 'elbow'
          ? 'Approximate centreline arc length; segmented or pressed elbow development, throat/back geometry and seam allowances are not resolved.'
          : 'Straight tube estimate using section perimeter plus a seam allowance; lock seams, end treatments and connection details are excluded.';
    return { perimeter, blankWidth, centreline, area: areaEach * v.qty, mass, method };
  }, [kind, shape, v, thickness]);

  const fields: { key: keyof Inputs; label: string; show: boolean; step?: number }[] = [
    { key: 'width', label: 'Width (mm)', show: shape === 'rectangular' && kind !== 'elbow' },
    { key: 'depth', label: 'Depth (mm)', show: shape === 'rectangular' && kind !== 'elbow' },
    { key: 'diameter', label: 'Diameter (mm)', show: shape === 'round' },
    { key: 'height', label: 'Body height (mm)', show: kind === 'rainhead' },
    { key: 'length', label: 'Straight length (mm)', show: kind === 'downpipe' },
    { key: 'offset', label: 'Offset distance (mm)', show: kind === 'offset' },
    { key: 'angle', label: 'Offset / bend angle (°)', show: kind === 'offset' || kind === 'elbow', step: 1 },
    { key: 'radius', label: 'Centreline radius (mm)', show: kind === 'elbow' },
    { key: 'seam', label: 'Seam allowance (mm)', show: true },
    { key: 'qty', label: 'Quantity (pcs)', show: true, step: 1 },
  ];

  const exportCsv = () => {
    const rows = [
      ['SheetMetal CAD preliminary fitting schedule'], ['Product', titles[kind]], ['Section', shape], ['Material', material], ['Thickness (mm)', String(thickness)],
      ...fields.filter(f => f.show).map(f => [f.label, String(v[f.key])]),
      ['Section perimeter (mm)', fmt(calc.perimeter)], ['Indicative blank width incl. seam (mm)', fmt(calc.blankWidth)],
      ['Estimated centreline / straight length (mm)', fmt(calc.centreline)], ['Estimated sheet area total (m2)', fmt(calc.area)], ['Estimated mass total (kg)', fmt(calc.mass)],
      ['Calculation basis', calc.method], ['Important', 'Concept estimate only. Verify geometry, hydraulic performance, seams, bend allowances, connection details and fabrication method before manufacture.'],
    ];
    const csv = rows.map(row => row.map(cell => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `sheetmetal-${kind}-schedule.csv`; a.click(); URL.revokeObjectURL(url);
  };

  const preview = kind === 'rainhead'
    ? <g><path d="M88 55 H252 V148 L220 185 H120 L88 148 Z"/><path d="M145 185 V210 H195 V185" strokeDasharray="5 4"/><path d="M88 55 H252" strokeWidth="8"/><text x="170" y="42">RAINHEAD BODY</text></g>
    : kind === 'downpipe'
      ? shape === 'round' ? <g><ellipse cx="170" cy="65" rx="48" ry="18"/><path d="M122 65 V185 M218 65 V185"/><ellipse cx="170" cy="185" rx="48" ry="18"/><text x="170" y="215">ROUND DOWNPIPE</text></g> : <g><path d="M115 55 H225 V190 H115 Z"/><path d="M115 55 L170 35 L225 55" strokeDasharray="5 4"/><text x="170" y="215">RECTANGULAR DOWNPIPE</text></g>
      : kind === 'offset'
        ? <g><path d="M110 35 V88 L230 150 V205"/><path d="M90 35 V88 L210 150 V205"/><path d="M90 35 H110 M210 205 H230"/><path d="M110 88 L230 150" strokeDasharray="4 4"/><text x="170" y="225">OFFSET CENTRELINE</text></g>
        : <g><path d="M110 45 V105 Q110 165 170 165 H235"/><path d="M90 45 V105 Q90 185 170 185 H235"/><path d="M90 45 H110 M235 165 V185"/><path d="M110 105 Q110 165 170 165" strokeDasharray="4 4"/><text x="170" y="220">ELBOW / BEND</text></g>;

  return <div className="fixed inset-0 z-[85] bg-black/75 flex items-center justify-center p-2 sm:p-5" role="dialog" aria-modal="true" aria-label="Rainwater fittings studio">
    <div className="w-full max-w-6xl max-h-[96dvh] overflow-auto rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-3 border-b border-zinc-800 bg-zinc-900"><div className="flex items-center gap-3"><div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-300"><Waves size={20}/></div><div><h2 className="font-semibold text-zinc-100">Rainwater Fittings Studio</h2><p className="text-xs text-zinc-400">Rainheads · downpipes · offsets · elbows</p></div></div><button onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-800" aria-label="Close"><X size={20}/></button></header>
      <div className="grid lg:grid-cols-[1fr_1fr] gap-4 p-4">
        <section className="space-y-4">
          <div><div className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">Choose fitting</div><div className="grid grid-cols-2 gap-2">{(Object.keys(titles) as Kind[]).map(k => <button key={k} onClick={() => setKindSafe(k)} className={`rounded-lg border px-3 py-3 text-sm font-medium ${kind === k ? 'border-cyan-500 bg-cyan-500/10 text-cyan-200' : 'border-zinc-700 bg-zinc-800 text-zinc-300'}`}>{titles[k]}</button>)}</div></div>
          {kind !== 'rainhead' && <div><label className="block text-xs text-zinc-400 mb-1">Section shape</label><div className="flex gap-2">{(['rectangular','round'] as Shape[]).map(s => <button key={s} onClick={() => setShape(s)} className={`flex-1 rounded-lg border px-3 py-2 text-sm ${shape === s ? 'border-cyan-500 bg-cyan-500/10 text-cyan-200' : 'border-zinc-700 bg-zinc-800 text-zinc-300'}`}>{s === 'round' ? 'Round' : 'Rectangular'}</button>)}</div></div>}
          <div className="grid grid-cols-2 gap-3">{fields.filter(f => f.show).map(f => <label key={f.key} className="text-xs text-zinc-400">{f.label}<input type="number" min="0" step={f.step ?? 1} value={v[f.key]} onChange={e => update(f.key, e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base text-zinc-100 outline-none focus:border-cyan-500"/></label>)}</div>
          <div className="grid grid-cols-2 gap-3"><label className="text-xs text-zinc-400">Material<select value={material} onChange={e => setMaterial(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-zinc-100"><option>Pre-painted steel</option><option>Zincalume</option><option>Stainless steel</option><option>Aluminium</option><option>Copper</option></select></label><label className="text-xs text-zinc-400">Thickness<select value={thickness} onChange={e => setThickness(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-sm text-zinc-100">{[0.4,0.55,0.7,0.9,1.2,1.6].map(t => <option key={t} value={t}>{t.toFixed(2)} mm</option>)}</select></label></div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200"><strong>Preliminary design only.</strong> These estimates do not validate stormwater capacity, code compliance, wind loading, support spacing, bend deductions, mitres, seams, collars or machine-specific development. Confirm all dimensions and engineering requirements before fabrication.</div>
        </section>
        <section className="space-y-3">
          <div className="rounded-xl border border-zinc-800 bg-[#111923] p-3"><div className="mb-2 flex items-center gap-2 text-xs text-zinc-400"><Ruler size={14}/> Conceptual geometry preview · not to scale</div><svg viewBox="0 0 340 250" className="w-full" role="img" aria-label={`${titles[kind]} ${shape} schematic`}><defs><pattern id="fittingGrid17" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="#263748" strokeWidth=".6"/></pattern></defs><rect width="340" height="250" fill="url(#fittingGrid17)"/><g fill="none" stroke="#65d5f5" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">{preview}</g><g fill="#cbd5e1" fontSize="10" textAnchor="middle"><text x="170" y="18">{titles[kind].toUpperCase()} · {shape.toUpperCase()}</text></g></svg><div className="flex items-center gap-2 text-[10px] text-zinc-500"><ArrowLeftRight size={12}/> Schematic only; dimensions are reported in the schedule.</div></div>
          <div className="grid grid-cols-2 gap-2"><Metric label="Section perimeter" value={`${fmt(calc.perimeter)} mm`}/><Metric label="Blank width + seam" value={`${fmt(calc.blankWidth)} mm`}/><Metric label="Centreline / straight length" value={`${fmt(calc.centreline)} mm`}/><Metric label="Estimated sheet area" value={`${fmt(calc.area)} m²`}/><div className="col-span-2 rounded-lg border border-zinc-700 bg-zinc-800 p-3"><div className="text-xs text-zinc-400">Estimated total material mass</div><div className="mt-1 text-2xl font-semibold text-zinc-100">{fmt(calc.mass)} <span className="text-sm font-normal text-zinc-400">kg</span></div></div></div>
          <p className="text-[11px] leading-relaxed text-zinc-500">Calculation basis: {calc.method} Material mass uses a generic 7.85 g/cm³ density factor; adjust for actual alloy density for better estimates.</p>
          <button onClick={exportCsv} className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white hover:bg-cyan-500"><Download size={17}/> Export fitting schedule (CSV)</button>
        </section>
      </div>
    </div>
  </div>;
}
function Metric({ label, value }: { label: string; value: string }) { return <div className="rounded-lg bg-zinc-800 p-3"><div className="text-xs text-zinc-400">{label}</div><div className="mt-1 text-lg font-semibold text-zinc-100">{value}</div></div>; }
