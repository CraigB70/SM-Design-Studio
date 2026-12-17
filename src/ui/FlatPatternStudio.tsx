import { useMemo, useState } from 'react';
import { X, Download, FileImage, Scissors, Ruler } from 'lucide-react';

type Profile = 'box-gutter' | 'custom';
const n = (v: number) => Number.isFinite(v) ? Math.max(0, v) : 0;
const fmt = (v: number) => Number(v.toFixed(2));

export function FlatPatternStudio({ onClose }: { onClose: () => void }) {
  const [profile, setProfile] = useState<Profile>('box-gutter');
  const [base, setBase] = useState(300);
  const [side, setSide] = useState(150);
  const [returnLeg, setReturnLeg] = useState(25);
  const [thickness, setThickness] = useState(0.55);
  const [insideRadius, setInsideRadius] = useState(1);
  const [kFactor, setKFactor] = useState(0.42);
  const [length, setLength] = useState(3000);
  const [quantity, setQuantity] = useState(1);
  const [customLegs, setCustomLegs] = useState([300, 150, 25, 150, 25]);

  const legs = profile === 'box-gutter' ? [base, side, returnLeg, side, returnLeg] : customLegs;
  const bendCount = Math.max(0, legs.length - 1);
  const calc = useMemo(() => {
    const allowancePerBend = Math.PI / 2 * (insideRadius + kFactor * thickness);
    const developedWidth = legs.reduce((sum, leg) => sum + n(leg), 0) + bendCount * allowancePerBend;
    const area = developedWidth * n(length) * n(quantity) / 1_000_000;
    const mass = area * thickness * 7.85;
    const positions: number[] = [];
    let cursor = 0;
    legs.forEach((leg, i) => {
      cursor += n(leg);
      if (i < legs.length - 1) {
        positions.push(cursor + (i + 0.5) * allowancePerBend);
      }
    });
    return { allowancePerBend, developedWidth, area, mass, positions };
  }, [legs, bendCount, insideRadius, kFactor, thickness, length, quantity]);

  const exportDxf = () => {
    const w = calc.developedWidth;
    const h = n(length);
    const pair = (code: number, value: string | number) => `${code}\n${value}\n`;
    let dxf = pair(0,'SECTION') + pair(2,'HEADER') + pair(9,'$ACADVER') + pair(1,'AC1009') + pair(0,'ENDSEC');
    dxf += pair(0,'SECTION') + pair(2,'TABLES') + pair(0,'TABLE') + pair(2,'LAYER') + pair(70,2);
    dxf += pair(0,'LAYER') + pair(2,'CUT') + pair(70,0) + pair(62,7) + pair(6,'CONTINUOUS');
    dxf += pair(0,'LAYER') + pair(2,'FOLD') + pair(70,0) + pair(62,4) + pair(6,'DASHED') + pair(0,'ENDTAB') + pair(0,'ENDSEC');
    dxf += pair(0,'SECTION') + pair(2,'ENTITIES');
    const line = (x1:number,y1:number,x2:number,y2:number,layer:string) => pair(0,'LINE')+pair(8,layer)+pair(10,x1)+pair(20,y1)+pair(30,0)+pair(11,x2)+pair(21,y2)+pair(31,0);
    dxf += line(0,0,w,0,'CUT') + line(w,0,w,h,'CUT') + line(w,h,0,h,'CUT') + line(0,h,0,0,'CUT');
    calc.positions.forEach(x => { dxf += line(x,0,x,h,'FOLD'); });
    const text = (x:number,y:number,height:number,value:string) => pair(0,'TEXT')+pair(8,'CUT')+pair(10,x)+pair(20,y)+pair(30,0)+pair(40,height)+pair(1,value);
    dxf += text(5, Math.max(10,h/2), Math.max(5,Math.min(20,h/30)), `FLAT PATTERN - ${profile.toUpperCase()}`);
    dxf += text(5, Math.max(5,h/2-25), Math.max(4,Math.min(12,h/45)), `BLANK ${fmt(w)} x ${fmt(h)} mm - QTY ${quantity}`);
    dxf += pair(0,'ENDSEC') + pair(0,'EOF');
    const blob = new Blob([dxf], { type: 'application/dxf' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='sheetmetal-flat-pattern.dxf'; a.click(); URL.revokeObjectURL(url);
  };

  const exportSvg = () => {
    const w = calc.developedWidth, h = n(length), pad = Math.max(w,h)*0.08, viewW=w+2*pad, viewH=h+2*pad;
    const foldLines = calc.positions.map(x => `<line x1="${pad+x}" y1="${pad}" x2="${pad+x}" y2="${pad+h}" stroke="#087eaa" stroke-width="1.2" stroke-dasharray="7 5"/>`).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${viewW}" height="${viewH}" viewBox="0 0 ${viewW} ${viewH}"><rect width="100%" height="100%" fill="white"/><rect x="${pad}" y="${pad}" width="${w}" height="${h}" fill="none" stroke="#111827" stroke-width="2"/>${foldLines}<g fill="#111827" font-family="Arial" font-size="${Math.max(10,Math.min(24,w/25))}"><text x="${pad}" y="${pad/2}">BLANK WIDTH: ${fmt(w)} mm</text><text x="${pad}" y="${pad+h+pad/2}">LENGTH: ${fmt(h)} mm | QTY: ${quantity}</text><text x="${pad+8}" y="${pad+24}">CUT OUTLINE: solid | FOLD LINES: dashed</text></g></svg>`;
    const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})); const a=document.createElement('a'); a.href=url; a.download='sheetmetal-flat-pattern.svg'; a.click(); URL.revokeObjectURL(url);
  };

  const scale = 520 / Math.max(calc.developedWidth, length, 1);
  const x = 30, y = 28, pw = calc.developedWidth * scale, ph = length * scale;
  return <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-2 sm:p-5" role="dialog" aria-modal="true" aria-label="Flat pattern studio">
    <div className="w-full max-w-6xl max-h-[95dvh] overflow-auto rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3"><div className="flex items-center gap-2"><div className="rounded-lg bg-sky-500/15 p-2 text-sky-300"><Scissors size={19}/></div><div><div className="font-semibold text-zinc-100">2D Flat Pattern Studio</div><div className="text-xs text-zinc-400">Parametric blank layout · DXF and SVG export</div></div></div><button onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-800" aria-label="Close"><X size={20}/></button></div>
      <div className="grid lg:grid-cols-[360px_1fr] gap-4 p-4">
        <section className="space-y-3">
          <label className="block text-xs text-zinc-400">Pattern type<select value={profile} onChange={e=>setProfile(e.target.value as Profile)} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-zinc-100"><option value="box-gutter">Open box gutter (5 legs)</option><option value="custom">Custom straight-leg profile</option></select></label>
          {profile==='box-gutter' ? <div className="grid grid-cols-2 gap-2">{[[base,setBase,'Base width'],[side,setSide,'Side depth'],[returnLeg,setReturnLeg,'Return leg']].map(([val,setter,label])=><label key={String(label)} className="text-xs text-zinc-400">{String(label)} (mm)<input type="number" min="0" value={val as number} onChange={e=>(setter as (v:number)=>void)(n(Number(e.target.value)))} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-base text-zinc-100"/></label>)}</div> : <div className="space-y-2"><div className="text-xs text-zinc-400">Straight leg lengths (mm), in profile order</div>{customLegs.map((v,i)=><label key={i} className="flex items-center gap-2 text-xs text-zinc-400">Leg {i+1}<input type="number" min="0" value={v} onChange={e=>setCustomLegs(old=>old.map((leg,j)=>j===i?Math.max(0, Number(e.target.value)||0):leg))} className="ml-auto w-28 rounded-lg border border-zinc-700 bg-zinc-950 p-2 text-base text-zinc-100"/></label>)}<div className="flex gap-2"><button onClick={()=>setCustomLegs(old=>[...old,100])} className="rounded-lg bg-zinc-800 px-3 py-2 text-xs text-zinc-200">Add leg</button><button onClick={()=>setCustomLegs(old=>old.length>2?old.slice(0,-1):old)} className="rounded-lg bg-zinc-800 px-3 py-2 text-xs text-zinc-200">Remove last</button></div></div>}
          <div className="grid grid-cols-2 gap-2">{[[thickness,setThickness,'Thickness (mm)'],[insideRadius,setInsideRadius,'Inside radius (mm)'],[kFactor,setKFactor,'K-factor'],[length,setLength,'Pattern length (mm)'],[quantity,setQuantity,'Quantity']].map(([val,setter,label])=><label key={String(label)} className="text-xs text-zinc-400">{String(label)}<input type="number" min="0" step="0.01" value={val as number} onChange={e=>(setter as (v:number)=>void)(n(Number(e.target.value)))} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-base text-zinc-100"/></label>)}</div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200"><strong>Calculation basis:</strong> Each leg value is treated as a straight tangent length. A 90° bend allowance is added for each bend using BA = π/2 × (inside radius + K × thickness). Set the radius and K-factor to match your material and folding process.</div>
          <div className="rounded-lg border border-zinc-700 bg-zinc-800/70 p-3 text-xs text-zinc-300">This is a 2D layout aid, not a validated press-brake program. The DXF contains the blank perimeter and fold guide lines only. Confirm bend deductions, corner reliefs, seams, tooling, grain direction and dimensions with a test piece before production.</div>
        </section>
        <section className="space-y-3 min-w-0">
          <div className="rounded-xl border border-zinc-800 bg-[#111923] p-3"><div className="mb-2 flex items-center gap-2 text-xs text-zinc-400"><Ruler size={14}/> Flat blank preview · schematic scale</div><svg viewBox="0 0 580 580" className="w-full max-h-[55dvh]" role="img" aria-label="Flat pattern with cut perimeter and fold lines"><defs><pattern id="fpGrid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#2b3b4b" strokeWidth=".5"/></pattern></defs><rect width="580" height="580" fill="url(#fpGrid)"/><g transform={`translate(${x},${y})`}><rect width={Math.max(1,pw)} height={Math.max(1,ph)} fill="#b9d6df" fillOpacity=".12" stroke="#e2e8f0" strokeWidth="2"/>{calc.positions.map((pos,i)=><line key={i} x1={pos*scale} x2={pos*scale} y1="0" y2={ph} stroke="#38bdf8" strokeWidth="1.6" strokeDasharray="7 5"/>)}<text x={pw/2} y={Math.max(14,ph/2)} textAnchor="middle" fill="#e2e8f0" fontSize="12">{fmt(calc.developedWidth)} mm × {fmt(length)} mm</text></g><text x="290" y="570" textAnchor="middle" fill="#94a3b8" fontSize="10">Solid = cut perimeter · Dashed blue = fold guides</text></svg></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[['Developed width',`${fmt(calc.developedWidth)} mm`],['Bend allowance',`${fmt(calc.allowancePerBend)} mm / bend`],['Total area',`${fmt(calc.area)} m²`],['Estimated mass',`${fmt(calc.mass)} kg`]].map(([label,value])=><div key={label} className="rounded-lg bg-zinc-800 p-3"><div className="text-[11px] text-zinc-400">{label}</div><div className="mt-1 text-base font-semibold text-zinc-100">{value}</div></div>)}</div>
          <div className="flex flex-col sm:flex-row gap-2"><button onClick={exportDxf} className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-sky-600 hover:bg-sky-500 px-4 py-3 font-semibold text-white"><Download size={17}/> Export DXF</button><button onClick={exportSvg} className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 px-4 py-3 font-semibold text-zinc-100"><FileImage size={17}/> Export SVG</button></div>
        </section>
      </div>
    </div>
  </div>;
}
