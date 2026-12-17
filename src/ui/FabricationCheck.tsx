import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, Printer, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { checkProfileLimits } from '../core/profile/limits';
import { estimateCost } from '../core/profile/costing';
import { girth, totalFoldCount } from '../core/profile/geometry';

export function FabricationCheck({ onClose }: { onClose: () => void }) {
  const profile = useAppStore((s) => s.profile);
  const [quantity, setQuantity] = useState(1);
  const warnings = useMemo(() => checkProfileLimits(profile), [profile]);
  const estimate = useMemo(() => estimateCost(profile, quantity, undefined, totalFoldCount(profile)), [profile, quantity]);
  const folds = totalFoldCount(profile);
  const valid = profile.segments.length >= 2 && profile.segments.every((s) => Number.isFinite(s.length) && s.length > 0);
  const money = (n: number) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(n);

  const printReport = () => {
    const rows = [
      ['Product', profile.name], ['Material', profile.materialId || 'Not selected'],
      ['Thickness', `${profile.thickness} mm`], ['Run length', `${profile.runLength} mm`],
      ['Girth / blank width', `${girth(profile)} mm`], ['Fold count', String(folds)],
      ['Quantity', String(quantity)], ['Estimated total mass', `${estimate.massKg} kg`],
      ['Estimated material + process cost', money(estimate.total)],
    ];
    const html = `<!doctype html><html><head><title>Fabrication check - ${profile.name}</title><style>body{font:14px Arial,sans-serif;margin:32px;color:#172033}h1{font-size:22px}table{border-collapse:collapse;width:100%;max-width:700px}td{padding:9px;border-bottom:1px solid #ddd}td:first-child{font-weight:bold;width:42%}.warn{color:#a14b00;margin:8px 0}.ok{color:#176b42}</style></head><body><h1>Fabrication check sheet</h1><h2>${profile.name}</h2><table>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><h2>Design checks</h2>${warnings.length ? warnings.map(w=>`<p class="warn">${w.level.toUpperCase()}: ${w.message}</p>`).join('') : '<p class="ok">No limit warnings generated.</p>'}<p><small>Indicative estimate only. Confirm material pricing, brake capacity, bend allowances and site requirements before manufacture.</small></p><script>window.onload=()=>window.print()</script></body></html>`;
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(html); w.document.close();
  };

  return <div className="fixed inset-0 z-[100] bg-black/70 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-label="Fabrication check">
    <div className="w-full max-w-2xl max-h-[92dvh] overflow-auto rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900 px-4 py-3">
        <div className="flex items-center gap-2"><ClipboardCheck className="text-sky-400" size={20}/><div><h2 className="font-semibold text-zinc-100">Fabrication check</h2><p className="text-xs text-zinc-500">Review the active flashing before producing it</p></div></div>
        <button onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800" aria-label="Close"><X size={18}/></button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-4">
        {[['Blank width', `${girth(profile)} mm`], ['Folds', String(folds)], ['Thickness', `${profile.thickness} mm`], ['Run', `${profile.runLength} mm`]].map(([label,value])=><div key={label} className="rounded-xl border border-zinc-800 bg-zinc-950 p-3"><div className="text-[11px] text-zinc-500">{label}</div><div className="mt-1 text-lg font-semibold tabular-nums text-zinc-100">{value}</div></div>)}
      </div>
      <div className="px-4 pb-4">
        <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold text-sm">Design checks</h3><span className={`text-xs rounded-full px-2 py-1 ${!valid || warnings.some(w=>w.level==='warn') ? 'bg-amber-950 text-amber-300' : 'bg-emerald-950 text-emerald-300'}`}>{!valid ? 'Incomplete profile' : warnings.some(w=>w.level==='warn') ? 'Review required' : 'No major warnings'}</span></div>
        {!valid && <div className="mb-2 flex gap-2 rounded-lg border border-amber-900 bg-amber-950/40 p-3 text-sm text-amber-200"><AlertTriangle size={17} className="shrink-0"/>Add at least two valid profile segments before fabrication.</div>}
        {warnings.length ? <div className="space-y-2">{warnings.map((w,i)=><div key={i} className="flex gap-2 rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-sm"><AlertTriangle size={16} className={w.level==='warn'?'text-amber-400':'text-sky-400'}/><span className="text-zinc-300">{w.message}</span></div>)}</div> : <div className="flex items-center gap-2 rounded-lg border border-emerald-900/70 bg-emerald-950/30 p-3 text-sm text-emerald-300"><CheckCircle2 size={17}/>No limit warnings generated for this profile.</div>}
        <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-950 p-3">
          <h3 className="font-semibold text-sm">Production estimate</h3><label className="mt-3 block text-xs text-zinc-400">Quantity</label><input type="number" min="1" max="100000" step="1" value={quantity} onChange={e=>setQuantity(Math.max(1,Math.min(100000,Math.floor(Number(e.target.value)||1))))} className="mt-1 w-28 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-zinc-100"/>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><div className="text-xs text-zinc-500">Estimated total mass</div><div className="mt-1 font-semibold text-zinc-100">{estimate.massKg} kg</div></div><div><div className="text-xs text-zinc-500">Estimated total cost</div><div className="mt-1 font-semibold text-sky-300">{money(estimate.total)}</div></div><div><div className="text-xs text-zinc-500">Material cost</div><div className="text-zinc-300">{money(estimate.materialCost)}</div></div><div><div className="text-xs text-zinc-500">Process cost</div><div className="text-zinc-300">{money(estimate.processCost)}</div></div></div>
          <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">Uses the application's current material preset pricing and default process rates. This is an indicative estimate, not a supplier quote or certified manufacturing approval.</p>
        </div>
      </div>
      <div className="sticky bottom-0 flex justify-end gap-2 border-t border-zinc-800 bg-zinc-900 p-3"><button onClick={onClose} className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300">Close</button><button onClick={printReport} className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500"><Printer size={16}/>Print check sheet</button></div>
    </div>
  </div>;
}
