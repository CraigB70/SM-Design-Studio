import { useMemo, useState } from 'react';
import { X, Download, Ruler, Droplets } from 'lucide-react';

type Kind = 'box-gutter' | 'sump' | 'tapered-sump' | 'rainhead' | 'external-bracket';
const labels: Record<Kind, string> = {
  'box-gutter': 'Box gutter', sump: 'Sump', 'tapered-sump': 'Tapered sump',
  rainhead: 'Rainhead', 'external-bracket': 'External bracket',
};
type Values = { a: number; b: number; c: number; d: number; length: number; qty: number };
const defaults: Record<Kind, Values> = {
  'box-gutter': { a: 300, b: 150, c: 75, d: 25, length: 3000, qty: 1 },
  sump: { a: 300, b: 300, c: 150, d: 100, length: 300, qty: 1 },
  'tapered-sump': { a: 400, b: 400, c: 250, d: 150, length: 250, qty: 1 },
  rainhead: { a: 300, b: 250, c: 150, d: 100, length: 300, qty: 1 },
  'external-bracket': { a: 300, b: 150, c: 40, d: 25, length: 900, qty: 4 },
};
const density = 7.85; // kg/m² per mm of steel thickness
const safe = (v: number) => Number.isFinite(v) ? Math.max(0, v) : 0;

export function RainwaterDesigner({ onClose }: { onClose: () => void }) {
  const [kind, setKind] = useState<Kind>('box-gutter');
  const [v, setV] = useState<Values>(defaults['box-gutter']);
  const [material, setMaterial] = useState('0.55 mm');
  const update = (key: keyof Values, value: string) => setV(old => ({ ...old, [key]: safe(Number(value) || 0) }));
  const result = useMemo(() => {
    let blank = 0;
    let run = v.length;
    let method = 'Rectangular wrap estimate; seams, hems and end closures excluded.';
    if (kind === 'box-gutter') blank = v.a + 2 * v.b + 2 * v.c + 2 * v.d;
    if (kind === 'sump' || kind === 'rainhead') blank = 2 * (v.a + v.b) + 2 * v.c;
    if (kind === 'tapered-sump') {
      // Four-sided hopper approximation: two developed trapezoid panels in each direction.
      const slantA = Math.hypot(v.c, Math.max(0, (v.a - v.d) / 2));
      const slantB = Math.hypot(v.c, Math.max(0, (v.b - v.d) / 2));
      blank = 2 * slantA + 2 * slantB;
      run = (v.a + v.b) / 2;
      method = 'Four-sided tapered hopper approximation using equal outlet reduction in both directions. Corner seams and allowances excluded.';
    }
    if (kind === 'external-bracket') {
      blank = v.a + 2 * v.b + 2 * v.c + v.d;
      run = v.length;
      method = 'Single-piece bracket strip estimate. Fold radii, fixing holes, stiffeners and structural capacity are not included.';
    }
    const area = blank * run / 1_000_000 * v.qty;
    const thickness = parseFloat(material) || 0.55;
    const mass = area * density * thickness;
    return { blank, area, mass, method };
  }, [kind, v, material]);

  const fields: [keyof Values, string, string][] = kind === 'box-gutter'
    ? [['a','Base width','mm'],['b','Side depth','mm'],['c','Return','mm'],['d','Edge / welt allowance','mm'],['length','Gutter length','mm'],['qty','Quantity','pcs']]
    : kind === 'tapered-sump'
      ? [['a','Top width','mm'],['b','Top depth','mm'],['c','Sump height','mm'],['d','Outlet width (square outlet assumed)','mm'],['length','Reference body size','mm'],['qty','Quantity','pcs']]
      : kind === 'external-bracket'
        ? [['a','Gutter support width','mm'],['b','Downstand / leg depth','mm'],['c','Fixing flange width','mm'],['d','Fold allowance estimate','mm'],['length','Bracket strip length','mm'],['qty','Quantity','pcs']]
        : [['a','Front width','mm'],['b','Side depth','mm'],['c','Body height','mm'],['d','Outlet width / diameter','mm'],['length','Body reference length','mm'],['qty','Quantity','pcs']];

  const exportCsv = () => {
    const rows = [['Item', labels[kind]], ['Material thickness', material], ...fields.map(([key,label]) => [label, String(v[key])]),
      ['Indicative developed width / perimeter (mm)', String(result.blank.toFixed(1))], ['Estimated sheet area (m2)', result.area.toFixed(3)],
      ['Indicative material mass (kg)', result.mass.toFixed(2)], ['Calculation basis', result.method],
      ['Design limitation', 'Concept estimate only. Verify final geometry, seams, bend allowances, hydraulic capacity, support and structural design before fabrication.']];
    const csv = rows.map(r => r.map(x => `"${x.replaceAll('"','""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `sheetmetal-${kind}-schedule.csv`; a.click(); URL.revokeObjectURL(url);
  };

  const shape = kind === 'box-gutter' || kind === 'external-bracket'
    ? 'M70 65 V165 H270 V65 M70 165 L55 150 M270 165 L285 150'
    : kind === 'tapered-sump'
      ? 'M55 55 H285 L225 185 H115 Z M115 185 H225'
      : kind === 'sump'
        ? 'M80 55 V155 L115 190 H225 L260 155 V55'
        : 'M90 45 V160 H250 V45 M90 160 L120 190 H220 L250 160';
  return <div className="fixed inset-0 z-[80] bg-black/70 flex items-center justify-center p-2 sm:p-5" role="dialog" aria-modal="true" aria-label="Rainwater goods and bracket designer">
    <div className="w-full max-w-5xl max-h-[95dvh] overflow-auto rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 py-3 border-b border-zinc-800 bg-zinc-900"><div className="flex items-center gap-2"><div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-300"><Droplets size={19}/></div><div><div className="font-semibold text-zinc-100">Rainwater Goods & Bracket Designer</div><div className="text-xs text-zinc-400">Concept dimensions, unfolded estimates and preliminary material schedule</div></div></div><button onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-800" aria-label="Close"><X size={20}/></button></div>
      <div className="grid lg:grid-cols-[1fr_1fr] gap-4 p-4">
        <section className="space-y-4">
          <div><label className="block text-xs text-zinc-400 mb-1">Product type</label><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{(Object.keys(labels) as Kind[]).map(k => <button key={k} onClick={() => { setKind(k); setV(defaults[k]); }} className={`rounded-lg border px-2 py-3 text-sm ${kind === k ? 'border-cyan-500 bg-cyan-500/10 text-cyan-200' : 'border-zinc-700 bg-zinc-800 text-zinc-300'}`}>{labels[k]}</button>)}</div></div>
          <div className="grid grid-cols-2 gap-3">{fields.map(([key,label,unit]) => <label key={key} className="text-xs text-zinc-400">{label}<div className="mt-1 flex items-center rounded-lg border border-zinc-700 bg-zinc-950 px-2"><input type="number" min="0" step="1" value={v[key]} onChange={e => update(key,e.target.value)} className="w-full bg-transparent py-2.5 text-base text-zinc-100 outline-none"/><span className="text-[10px] text-zinc-500">{unit}</span></div></label>)}</div>
          <label className="block text-xs text-zinc-400">Sheet thickness<select value={material} onChange={e => setMaterial(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-base text-zinc-100"><option>0.40 mm</option><option>0.55 mm</option><option>0.70 mm</option><option>0.90 mm</option><option>1.20 mm</option></select></label>
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200"><strong>Design limitation:</strong> These are preliminary geometry and material estimates, not fabrication-ready patterns or certified structural/hydraulic designs. No validated fall, flow capacity, bend deduction, corner seams, hole placement, bracket loading or support spacing is calculated.</div>
        </section>
        <section className="space-y-3">
          <div className="rounded-xl border border-zinc-800 bg-[#111923] p-3"><div className="flex items-center gap-2 text-xs text-zinc-400 mb-2"><Ruler size={14}/> Indicative profile preview · not to scale</div><svg viewBox="0 0 340 230" className="w-full" role="img" aria-label={`${labels[kind]} conceptual section preview`}><defs><pattern id="metalGrid15" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#263748" strokeWidth=".5"/></pattern></defs><rect width="340" height="230" fill="url(#metalGrid15)"/><path d={shape} fill="none" stroke="#67d5f5" strokeWidth="5" strokeLinejoin="round"/><path d="M70 180H270" stroke="#e2e8f0" strokeWidth="1"/><text x="170" y="198" textAnchor="middle" fill="#cbd5e1" fontSize="11">{v.a} mm nominal width</text><text x="28" y="118" fill="#cbd5e1" fontSize="11" transform="rotate(-90 28 118)">{v.b} mm</text><text x="170" y="25" textAnchor="middle" fill="#94a3b8" fontSize="10">{labels[kind]} · concept only</text></svg></div>
          <div className="grid grid-cols-2 gap-2"><div className="rounded-lg bg-zinc-800 p-3"><div className="text-xs text-zinc-400">Indicative developed width</div><div className="text-xl font-semibold text-zinc-100">{result.blank.toFixed(0)} <span className="text-xs text-zinc-400">mm</span></div></div><div className="rounded-lg bg-zinc-800 p-3"><div className="text-xs text-zinc-400">Estimated sheet area</div><div className="text-xl font-semibold text-zinc-100">{result.area.toFixed(2)} <span className="text-xs text-zinc-400">m²</span></div></div><div className="rounded-lg bg-zinc-800 p-3 col-span-2"><div className="text-xs text-zinc-400">Indicative material mass</div><div className="text-xl font-semibold text-zinc-100">{result.mass.toFixed(2)} <span className="text-xs text-zinc-400">kg</span></div></div></div>
          <p className="text-[11px] leading-relaxed text-zinc-500">Basis: {result.method}</p>
          <button onClick={exportCsv} className="w-full flex items-center justify-center gap-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 px-4 py-3 font-semibold text-white"><Download size={17}/> Export preliminary schedule (CSV)</button>
        </section>
      </div>
    </div>
  </div>;
}
