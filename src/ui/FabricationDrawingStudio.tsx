import { useMemo, useState } from 'react';
import { X, Download, FileImage, Ruler, Scissors, FileSpreadsheet } from 'lucide-react';

type Leg = { label: string; value: number };
const safe = (v: number) => Number.isFinite(v) ? Math.max(0, v) : 0;
const f = (v: number) => Number(v.toFixed(1));
const mm = (v: number) => `${f(v)} mm`;
const xml = (v: string) => v.replace(/[&<>\"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&apos;' }[ch] || ch));

export function FabricationDrawingStudio({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('Custom flashing');
  const [legs, setLegs] = useState<Leg[]>([
    { label: 'A', value: 25 }, { label: 'B', value: 100 },
    { label: 'C', value: 150 }, { label: 'D', value: 100 }, { label: 'E', value: 25 },
  ]);
  const [thickness, setThickness] = useState(0.55);
  const [radius, setRadius] = useState(1);
  const [k, setK] = useState(0.42);
  const [length, setLength] = useState(2400);
  const [seam, setSeam] = useState(0);
  const [qty, setQty] = useState(1);
  const [density, setDensity] = useState(7.85);

  const calc = useMemo(() => {
    const t = safe(thickness), r = safe(radius), kf = safe(k);
    const ba = Math.PI / 2 * (r + kf * t);
    const developed = legs.reduce((s, leg) => s + safe(leg.value), 0) + Math.max(0, legs.length - 1) * ba + safe(seam);
    const run = safe(length), q = Math.max(1, Math.floor(qty || 1));
    const areaEach = developed * run / 1_000_000;
    const massEach = areaEach * t * safe(density);
    const foldXs: number[] = [];
    let cursor = 0;
    legs.forEach((leg, i) => { cursor += safe(leg.value); if (i < legs.length - 1) foldXs.push(cursor + (i + 0.5) * ba); });
    return { ba, developed, run, q, areaEach, massEach, totalArea: areaEach*q, totalMass: massEach*q, foldXs };
  }, [legs, thickness, radius, k, length, seam, qty, density]);

  const download = (filename: string, data: string, type: string) => {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  };

  const svg = useMemo(() => {
    const W = 1000, H = 640, left = 90, top = 80, pw = 700, ph = 390;
    const sx = pw / Math.max(calc.developed, 1), sy = ph / Math.max(calc.run, 1);
    const xDim = left + pw + 36, yDim = top + ph + 42;
    const folds = calc.foldXs.map(x => `<line x1="${left+x*sx}" y1="${top}" x2="${left+x*sx}" y2="${top+ph}" stroke="#0785b8" stroke-width="2" stroke-dasharray="9 6"/>`).join('');
    const dimH = `<line x1="${left}" y1="${yDim}" x2="${left+pw}" y2="${yDim}" stroke="#222"/><path d="M${left} ${yDim-7}v14 M${left+pw} ${yDim-7}v14" stroke="#222"/><text x="${left+pw/2}" y="${yDim+24}" text-anchor="middle" font-size="18" fill="#111">Blank width ${mm(calc.developed)}</text>`;
    const dimV = `<line x1="${xDim}" y1="${top}" x2="${xDim}" y2="${top+ph}" stroke="#222"/><path d="M${xDim-7} ${top}h14 M${xDim-7} ${top+ph}h14" stroke="#222"/><text x="${xDim+18}" y="${top+ph/2}" transform="rotate(90 ${xDim+18} ${top+ph/2})" text-anchor="middle" font-size="18" fill="#111">Cut length ${mm(calc.run)}</text>`;
    const legLabels = legs.map((leg, i) => `<text x="${left+(legs.slice(0,i).reduce((s,l)=>s+l.value,0)+leg.value/2)*sx}" y="${top-16}" text-anchor="middle" font-size="15" fill="#111">${leg.label}: ${f(leg.value)} mm</text>`).join('');
    const notes = `<text x="${left}" y="550" font-size="15" fill="#333">${xml(name)} | Thickness ${f(thickness)} mm | Inside radius ${f(radius)} mm | K ${f(k)}</text><text x="${left}" y="578" font-size="14" fill="#555">Fold guides are indicative. Verify bend deductions, reliefs, seams and tooling before manufacture.</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/><text x="${left}" y="38" font-family="Arial" font-size="24" font-weight="bold" fill="#111">${xml(name)} — flat pattern drawing</text><rect x="${left}" y="${top}" width="${pw}" height="${ph}" fill="#e9f1f4" stroke="#111" stroke-width="3"/>${folds}${legLabels}${dimH}${dimV}${notes}</svg>`;
  }, [calc, legs, name, thickness, radius, k]);

  const exportSvg = () => download('fabrication-drawing.svg', svg, 'image/svg+xml');
  const exportDxf = () => {
    const pair = (c: number, v: string|number) => `${c}\n${v}\n`;
    let d = pair(0,'SECTION')+pair(2,'HEADER')+pair(9,'$ACADVER')+pair(1,'AC1009')+pair(0,'ENDSEC');
    d += pair(0,'SECTION')+pair(2,'TABLES')+pair(0,'TABLE')+pair(2,'LAYER')+pair(70,2);
    d += pair(0,'LAYER')+pair(2,'CUT')+pair(70,0)+pair(62,7)+pair(6,'CONTINUOUS');
    d += pair(0,'LAYER')+pair(2,'FOLD')+pair(70,0)+pair(62,4)+pair(6,'DASHED')+pair(0,'ENDTAB')+pair(0,'ENDSEC');
    d += pair(0,'SECTION')+pair(2,'ENTITIES');
    const line=(x1:number,y1:number,x2:number,y2:number,layer:string)=>pair(0,'LINE')+pair(8,layer)+pair(10,x1)+pair(20,y1)+pair(30,0)+pair(11,x2)+pair(21,y2)+pair(31,0);
    const w=calc.developed,h=calc.run;
    d+=line(0,0,w,0,'CUT')+line(w,0,w,h,'CUT')+line(w,h,0,h,'CUT')+line(0,h,0,0,'CUT');
    calc.foldXs.forEach(x=>{d+=line(x,0,x,h,'FOLD');});
    const txt=(x:number,y:number,size:number,s:string)=>pair(0,'TEXT')+pair(8,'CUT')+pair(10,x)+pair(20,y)+pair(30,0)+pair(40,size)+pair(1,s);
    d+=txt(5,Math.max(20,h/2),Math.max(5,Math.min(20,h/30)),`${xml(name)} BLANK ${f(w)} x ${f(h)} mm`);
    d+=pair(0,'ENDSEC')+pair(0,'EOF');
    download('fabrication-flat-pattern.dxf',d,'application/dxf');
  };
  const exportCsv = () => {
    const rows = [['Item','Value','Unit'],['Product',name,''],['Legs',legs.map(l=>`${l.label}:${f(l.value)}`).join(' | '),'mm'],['Developed blank width',f(calc.developed),'mm'],['Cut length',f(calc.run),'mm'],['Thickness',f(thickness),'mm'],['Inside radius',f(radius),'mm'],['K-factor',f(k),''],['Bend allowance per 90 degree bend',f(calc.ba),'mm'],['Quantity',calc.q,'pcs'],['Total sheet area',f(calc.totalArea),'m2'],['Estimated total mass',f(calc.totalMass),'kg'],['Calculation note','BA = pi/2 x (R + K x T); straight leg lengths are treated as tangent lengths','']];
    download('fabrication-cut-list.csv',rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\r\n'),'text/csv');
  };

  return <div className="fixed inset-0 z-[95] bg-black/80 flex items-center justify-center p-2 sm:p-5" role="dialog" aria-modal="true" aria-label="Fabrication drawing studio">
    <div className="w-full max-w-7xl max-h-[96dvh] overflow-auto rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3"><div className="flex items-center gap-3"><div className="rounded-lg bg-cyan-500/15 p-2 text-cyan-300"><Ruler size={19}/></div><div><div className="font-semibold text-zinc-100">Fabrication Drawing Studio</div><div className="text-xs text-zinc-400">Dimensioned blank drawing · DXF · SVG · cut-list CSV</div></div></div><button onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-800" aria-label="Close"><X size={20}/></button></div>
      <div className="grid xl:grid-cols-[330px_1fr] gap-4 p-4">
        <section className="space-y-3">
          <label className="block text-xs text-zinc-400">Drawing / product name<input value={name} onChange={e=>setName(e.target.value)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-base text-zinc-100"/></label>
          <div className="rounded-lg border border-zinc-700 p-3 space-y-2"><div className="text-xs font-semibold uppercase tracking-wide text-zinc-300">Profile legs · tangent lengths</div>{legs.map((leg,i)=><div key={i} className="grid grid-cols-[48px_1fr_34px] items-center gap-2"><span className="text-xs text-zinc-400">Leg {leg.label}</span><input type="number" min="0" step="0.5" value={leg.value} onChange={e=>setLegs(old=>old.map((v,j)=>j===i?{...v,value:safe(Number(e.target.value))}:v))} className="w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-base text-zinc-100"/><button onClick={()=>setLegs(old=>old.length>2?old.filter((_,j)=>j!==i):old)} className="rounded bg-zinc-800 p-2 text-zinc-300" title="Remove leg">×</button></div>)}<button onClick={()=>setLegs(old=>[...old,{label:String.fromCharCode(65+old.length),value:50}])} className="w-full rounded-lg bg-zinc-800 px-3 py-2 text-xs text-zinc-200">+ Add profile leg</button></div>
          <div className="grid grid-cols-2 gap-2">{[[thickness,setThickness,'Thickness (mm)',0.01],[radius,setRadius,'Inside radius (mm)',0.1],[k,setK,'K-factor',0.01],[length,setLength,'Cut length (mm)',1],[seam,setSeam,'Extra seam (mm)',0.5],[qty,setQty,'Quantity',1],[density,setDensity,'Density (g/cm³)',0.01]].map(([v,setter,label,step])=><label key={String(label)} className="text-xs text-zinc-400">{String(label)}<input type="number" min="0" step={Number(step)} value={Number(v)} onChange={e=>(setter as (n:number)=>void)(safe(Number(e.target.value)))} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-base text-zinc-100"/></label>)}</div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200"><strong>Important:</strong> This drawing uses a simplified 90° bend allowance and treats entered leg lengths as tangent lengths. It does not calculate bend deduction from your specific brake tooling, corner reliefs, notches, mitres or seams. Confirm with a test piece before cutting production material.</div>
          <div className="grid grid-cols-1 gap-2"><button onClick={exportDxf} className="flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-3 font-semibold text-white hover:bg-cyan-500"><Scissors size={17}/> Export DXF cutting outline</button><button onClick={exportSvg} className="flex items-center justify-center gap-2 rounded-lg bg-zinc-700 px-4 py-3 font-semibold text-white hover:bg-zinc-600"><FileImage size={17}/> Export dimensioned SVG</button><button onClick={exportCsv} className="flex items-center justify-center gap-2 rounded-lg bg-zinc-700 px-4 py-3 font-semibold text-white hover:bg-zinc-600"><FileSpreadsheet size={17}/> Export cut-list CSV</button></div>
        </section>
        <section className="space-y-3 min-w-0"><div className="rounded-xl border border-zinc-700 bg-white p-2"><div className="flex items-center justify-between px-2 py-1 text-xs text-zinc-600"><span>Drawing preview · schematic scale</span><span>Units: mm</span></div><div className="overflow-auto" dangerouslySetInnerHTML={{__html:svg}} /></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[['Developed width',mm(calc.developed)],['Cut length',mm(calc.run)],['Bend allowance / 90°',mm(calc.ba)],['Quantity',String(calc.q)],['Total area',`${f(calc.totalArea)} m²`],['Estimated mass',`${f(calc.totalMass)} kg`],['Fold guides',String(calc.foldXs.length)],['Thickness',mm(thickness)]].map(([label,value])=><div key={label} className="rounded-lg border border-zinc-800 bg-zinc-800/70 p-3"><div className="text-xs text-zinc-400">{label}</div><div className="mt-1 text-lg font-semibold text-zinc-100">{value}</div></div>)}</div>
          <div className="rounded-lg border border-zinc-700 bg-zinc-800/60 p-3 text-xs leading-relaxed text-zinc-300"><strong className="text-zinc-100">Drawing legend:</strong> Solid perimeter = cut outline. Dashed blue lines = 90° fold guides. Dimensions are generated from the current leg entries and calculation settings. The DXF includes perimeter and fold guide entities; dimensions and annotations are shown in the SVG and cut-list CSV.</div>
        </section>
      </div>
    </div>
  </div>;
}
