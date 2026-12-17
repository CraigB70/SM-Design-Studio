import { useMemo, useState } from 'react';
import { X, Layers, Download, Plus, Trash2, RotateCw, FileSpreadsheet } from 'lucide-react';

type Part = { id: number; name: string; width: number; height: number; qty: number; rotate: boolean };
type Placed = { part: Part; x: number; y: number; width: number; height: number; index: number; sheet: number };
const n = (v: number) => Number.isFinite(v) ? Math.max(0, v) : 0;
const fmt = (v: number) => Number(v.toFixed(1));

/** Simple shelf/row nesting helper. It is deliberately labelled as a heuristic, not an optimiser. */
function pack(parts: Part[], sheetW: number, sheetH: number, margin: number, gap: number) {
  const placed: Placed[] = [];
  const usableW = Math.max(0, sheetW - margin * 2), usableH = Math.max(0, sheetH - margin * 2);
  let x = margin, y = margin, rowH = 0, sheet = 1, index = 0;
  const expanded = parts.flatMap(p => Array.from({ length: Math.min(500, Math.max(0, Math.floor(p.qty))) }, () => p));
  for (const part of expanded) {
    const candidates = [{ w: n(part.width), h: n(part.height), rotated: false }, ...(part.rotate ? [{ w: n(part.height), h: n(part.width), rotated: true }] : [])];
    let choice = candidates.find(c => c.w <= usableW && c.h <= usableH && x + c.w <= sheetW - margin && y + c.h <= sheetH - margin);
    if (!choice) {
      x = margin; y += rowH + gap; rowH = 0;
      choice = candidates.find(c => c.w <= usableW && c.h <= usableH && x + c.w <= sheetW - margin && y + c.h <= sheetH - margin);
    }
    if (!choice) {
      sheet++; x = margin; y = margin; rowH = 0;
      choice = candidates.find(c => c.w <= usableW && c.h <= usableH);
    }
    if (!choice) continue;
    placed.push({ part, x, y, width: choice.w, height: choice.h, index: ++index, sheet });
    x += choice.w + gap; rowH = Math.max(rowH, choice.h);
  }
  return { placed, sheets: placed.length ? Math.max(...placed.map(p => p.sheet)) : 0, usableW, usableH };
}

export function SheetNestingStudio({ onClose }: { onClose: () => void }) {
  const [sheetW, setSheetW] = useState(1200);
  const [sheetH, setSheetH] = useState(2400);
  const [thickness, setThickness] = useState(0.55);
  const [margin, setMargin] = useState(10);
  const [gap, setGap] = useState(5);
  const [parts, setParts] = useState<Part[]>([
    { id: 1, name: 'Apron flashing blank', width: 265, height: 2400, qty: 2, rotate: false },
    { id: 2, name: 'Barge flashing blank', width: 180, height: 2400, qty: 2, rotate: false },
    { id: 3, name: 'Bracket blank', width: 180, height: 220, qty: 8, rotate: true },
  ]);
  const result = useMemo(() => pack(parts, n(sheetW), n(sheetH), n(margin), n(gap)), [parts, sheetW, sheetH, margin, gap]);
  const sheetArea = n(sheetW) * n(sheetH);
  const usedArea = result.placed.reduce((s, p) => s + p.width * p.height, 0);
  const efficiency = result.sheets && sheetArea ? usedArea / (result.sheets * sheetArea) * 100 : 0;
  const update = (id: number, key: keyof Part, value: string | number | boolean) => setParts(old => old.map(p => p.id === id ? { ...p, [key]: value } : p));
  const addPart = () => setParts(old => [...old, { id: Math.max(0, ...old.map(p => p.id)) + 1, name: `Part ${old.length + 1}`, width: 150, height: 300, qty: 1, rotate: true }]);
  const exportDxf = () => {
    const pair = (c: number, v: string | number) => `${c}\n${v}\n`;
    let dxf = pair(0,'SECTION')+pair(2,'HEADER')+pair(9,'$ACADVER')+pair(1,'AC1009')+pair(0,'ENDSEC')+pair(0,'SECTION')+pair(2,'ENTITIES');
    const line = (x1:number,y1:number,x2:number,y2:number) => pair(0,'LINE')+pair(8,'CUT')+pair(10,x1)+pair(20,y1)+pair(30,0)+pair(11,x2)+pair(21,y2)+pair(31,0);
    for (let sheet=1; sheet<=result.sheets; sheet++) {
      const offset=(sheet-1)*(n(sheetW)+100);
      dxf += line(offset,0,offset+n(sheetW),0)+line(offset+n(sheetW),0,offset+n(sheetW),n(sheetH))+line(offset+n(sheetW),n(sheetH),offset,n(sheetH))+line(offset,n(sheetH),offset,0);
      result.placed.filter(p=>p.sheet===sheet).forEach(p=>{
        const x=offset+p.x, y=p.y, w=p.width, h=p.height;
        dxf += line(x,y,x+w,y)+line(x+w,y,x+w,y+h)+line(x+w,y+h,x,y+h)+line(x,y+h,x,y);
      });
    }
    dxf += pair(0,'ENDSEC')+pair(0,'EOF');
    const url=URL.createObjectURL(new Blob([dxf],{type:'application/dxf'})); const a=document.createElement('a'); a.href=url; a.download='sheet-nesting-layout.dxf'; a.click(); URL.revokeObjectURL(url);
  };
  const exportCsv = () => {
    const rows = [['Part','Blank width mm','Blank length mm','Quantity','Rotatable'], ...parts.map(p=>[p.name,p.width,p.height,p.qty,p.rotate?'Yes':'No'])];
    const csv=rows.map(row=>row.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\r\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv'})); const a=document.createElement('a'); a.href=url; a.download='nesting-parts-list.csv'; a.click(); URL.revokeObjectURL(url);
  };
  const colors=['#38bdf8','#34d399','#fbbf24','#c084fc','#fb7185','#a3e635'];
  const scale=Math.min(500/Math.max(1,n(sheetW)),500/Math.max(1,n(sheetH)));
  return <div className="fixed inset-0 z-[95] bg-black/75 flex items-center justify-center p-2 sm:p-5" role="dialog" aria-modal="true" aria-label="Sheet nesting studio">
    <div className="w-full max-w-6xl max-h-[95dvh] overflow-auto rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3"><div className="flex items-center gap-2"><div className="rounded-lg bg-violet-500/15 p-2 text-violet-300"><Layers size={19}/></div><div><div className="font-semibold">Sheet Nesting Studio</div><div className="text-xs text-zinc-400">Arrange rectangular blanks on standard sheet stock</div></div></div><button onClick={onClose} className="p-2 rounded-lg hover:bg-zinc-800" aria-label="Close"><X size={20}/></button></div>
      <div className="grid lg:grid-cols-[370px_1fr] gap-4 p-4">
        <section className="space-y-3">
          <div className="grid grid-cols-2 gap-2">{[[sheetW,setSheetW,'Sheet width'],[sheetH,setSheetH,'Sheet length'],[thickness,setThickness,'Thickness mm'],[margin,setMargin,'Edge margin mm'],[gap,setGap,'Part gap mm']].map(([v,setter,label])=><label key={String(label)} className="text-xs text-zinc-400">{String(label)}<input type="number" min="0" step="0.1" value={v as number} onChange={e=>(setter as (v:number)=>void)(n(Number(e.target.value)))} className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-950 p-2.5 text-base text-zinc-100"/></label>)}</div>
          <div className="flex items-center justify-between"><div className="text-sm font-semibold">Parts / blanks</div><button onClick={addPart} className="flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white"><Plus size={14}/> Add part</button></div>
          <div className="space-y-2">{parts.map(p=><div key={p.id} className="rounded-lg border border-zinc-700 bg-zinc-800/60 p-3 space-y-2"><div className="flex gap-2"><input aria-label="Part name" value={p.name} onChange={e=>update(p.id,'name',e.target.value)} className="min-w-0 flex-1 rounded-md border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-sm text-zinc-100"/><button onClick={()=>setParts(old=>old.filter(x=>x.id!==p.id))} className="p-2 text-zinc-400 hover:text-red-300" aria-label="Remove part"><Trash2 size={15}/></button></div><div className="grid grid-cols-3 gap-2">{[['Width',p.width,'width'],['Length',p.height,'height'],['Qty',p.qty,'qty']].map(([label,val,key])=><label key={String(key)} className="text-[11px] text-zinc-400">{String(label)}<input type="number" min="0" value={val as number} onChange={e=>update(p.id,key as keyof Part,n(Number(e.target.value)))} className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 p-2 text-sm text-zinc-100"/></label>)}</div><label className="flex items-center gap-2 text-xs text-zinc-300"><input type="checkbox" checked={p.rotate} onChange={e=>update(p.id,'rotate',e.target.checked)}/> Allow 90° rotation <RotateCw size={13}/></label></div>)}</div>
          <div className="flex gap-2"><button onClick={exportDxf} className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-3 text-sm font-semibold text-white"><Download size={16}/> Export DXF</button><button onClick={exportCsv} className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-3 text-sm font-semibold"><FileSpreadsheet size={16}/> Parts CSV</button></div>
        </section>
        <section className="space-y-3 min-w-0">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{[['Sheets required',String(result.sheets)],['Placed blanks',String(result.placed.length)],['Area utilisation',`${fmt(efficiency)}%`],['Thickness',`${fmt(thickness)} mm`]].map(([a,b])=><div key={a} className="rounded-lg bg-zinc-800 p-3"><div className="text-[11px] text-zinc-400">{a}</div><div className="mt-1 text-lg font-semibold">{b}</div></div>)}</div>
          {result.sheets===0 ? <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 text-amber-200">No blanks fit the current sheet settings. Check dimensions, quantity, margins and gaps.</div> : <div className="space-y-3">{Array.from({length:result.sheets},(_,s)=><div key={s} className="rounded-xl border border-zinc-700 bg-[#111923] p-3"><div className="mb-2 text-xs text-zinc-300">Sheet {s+1} · {sheetW} × {sheetH} mm</div><svg viewBox={`0 0 ${Math.max(1,sheetW*scale+40)} ${Math.max(1,sheetH*scale+40)}`} className="w-full max-h-[55dvh]" role="img" aria-label={`Nesting layout sheet ${s+1}`}><rect x="20" y="20" width={sheetW*scale} height={sheetH*scale} fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.5"/>{result.placed.filter(p=>p.sheet===s+1).map(p=><g key={p.index}><rect x={20+p.x*scale} y={20+p.y*scale} width={p.width*scale} height={p.height*scale} fill={colors[(p.part.id-1)%colors.length]} fillOpacity=".24" stroke={colors[(p.part.id-1)%colors.length]} strokeWidth="1.5"/><text x={20+(p.x+p.width/2)*scale} y={20+(p.y+p.height/2)*scale} fill="#f8fafc" fontSize={Math.max(8,Math.min(14,scale*24))} textAnchor="middle" dominantBaseline="middle">{p.part.name.slice(0,18)}</text></g>)}</svg></div>)}</div>}
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200"><strong>Important:</strong> This is a simple shelf-packing estimate for rectangular blanks, not an optimised nesting engine. It does not account for irregular profiles, common-line cutting, grain direction, clamps, kerf compensation or tooling clearances. Check every layout before cutting. DXF output is a preliminary rectangle layout.</div>
        </section>
      </div>
    </div>
  </div>;
}
