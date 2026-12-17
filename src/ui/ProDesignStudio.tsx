import { useMemo, useRef, useState } from 'react';
import { Box, Download, FileUp, Layers3, PackageCheck, Search, X, Save, Eye } from 'lucide-react';
import { PRESETS, type PresetDef } from '../core/profile/presets';
import { saveToLibrary } from '../core/profile/library';
import { useAppStore } from '../store/useAppStore';

const groups = [
  { id: 'all', label: 'All profiles' },
  { id: 'flashing', label: 'Flashings' },
  { id: 'gutter', label: 'Gutters' },
  { id: 'capping', label: 'Cappings' },
] as const;

export function ProDesignStudio({ onClose }: { onClose: () => void }) {
  const [group, setGroup] = useState<(typeof groups)[number]['id']>('all');
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const profile = useAppStore((s) => s.profile);
  const replaceProfile = useAppStore((s) => s.replaceProfile);
  const setCenterView = useAppStore((s) => s.setCenterView);
  const setProductKind = useAppStore((s) => s.setProductKind);

  const visible = useMemo(() => PRESETS.filter((p) =>
    (group === 'all' || p.group === group) &&
    `${p.name} ${p.description}`.toLowerCase().includes(query.toLowerCase())
  ), [group, query]);

  const usePreset = (preset: PresetDef) => {
    const next = preset.build();
    replaceProfile(next);
    setProductKind('flashing');
    setCenterView('2d');
    setNotice(`${preset.name} loaded into the drawing workspace.`);
  };

  const saveCurrent = () => {
    try {
      saveToLibrary(profile, profile.name);
      setNotice(`“${profile.name}” saved to your on-device profile library.`);
    } catch {
      setNotice('Could not save this profile. Check available device storage.');
    }
  };

  const exportProject = () => {
    const payload = { format: 'SheetMetalCAD-Project', version: 1, exportedAt: new Date().toISOString(), profile };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `${(profile.name || 'sheetmetal-project').replace(/[^a-z0-9-_]+/gi, '-')}.smcad.json`; a.click();
    URL.revokeObjectURL(url);
    setNotice('Project file exported. Keep a copy with your job records.');
  };

  const importProject = async (file?: File) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const p = data?.profile;
      if (!p || typeof p.name !== 'string' || !Array.isArray(p.segments) || typeof p.thickness !== 'number' || typeof p.runLength !== 'number') throw new Error('Invalid project');
      const clean = { ...p, id: crypto.randomUUID(), segments: p.segments.map((s: any) => ({ ...s, id: crypto.randomUUID() })) };
      replaceProfile(clean);
      setProductKind('flashing');
      setCenterView('2d');
      setNotice(`Imported “${clean.name}”. Review dimensions and material settings before use.`);
    } catch {
      setNotice('That file could not be read as a SheetMetal CAD project. No changes were made.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-2 sm:p-5" role="dialog" aria-modal="true" aria-label="Professional design studio">
    <div className="w-full max-w-6xl max-h-[96dvh] overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-2xl flex flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3 shrink-0">
        <div className="flex items-center gap-3"><div className="rounded-xl bg-violet-500/15 p-2 text-violet-300"><Layers3 size={21}/></div><div><h2 className="font-semibold text-zinc-100">Professional Design Studio</h2><p className="text-xs text-zinc-400">Profile library · 3D inspection · portable project files</p></div></div>
        <button onClick={onClose} className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-white" aria-label="Close"><X size={20}/></button>
      </header>
      <div className="grid lg:grid-cols-[1fr_330px] min-h-0 flex-1">
        <section className="min-h-0 overflow-y-auto p-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between"><div><h3 className="text-base font-semibold text-zinc-100">Starter profile library</h3><p className="text-xs text-zinc-400 mt-1">Load a starting shape, then adjust every leg and bend in the main editor.</p></div><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a profile…" className="w-full sm:w-60 rounded-lg border border-zinc-700 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-zinc-100"/></div></div>
          <div className="flex gap-2 overflow-x-auto pb-1">{groups.map(g=><button key={g.id} onClick={()=>setGroup(g.id)} className={`rounded-lg px-3 py-2 text-xs whitespace-nowrap ${group===g.id?'bg-sky-600 text-white':'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}>{g.label}</button>)}</div>
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">{visible.map(p=><button key={p.id} onClick={()=>usePreset(p)} className="group text-left rounded-xl border border-zinc-700 bg-zinc-950/70 p-3 hover:border-sky-500 hover:bg-zinc-800/70 transition"><div className="flex items-center justify-between gap-2"><span className="font-semibold text-sm text-zinc-100">{p.name}</span><Box size={16} className="text-sky-300 shrink-0"/></div><p className="mt-1 text-xs leading-relaxed text-zinc-400">{p.description}</p><div className="mt-3 flex items-center justify-between"><span className="text-[10px] uppercase tracking-wider text-zinc-500">{p.group}</span><span className="text-xs text-sky-300 group-hover:text-sky-200">Load profile →</span></div></button>)}</div>
          {visible.length===0 && <div className="rounded-xl border border-dashed border-zinc-700 p-8 text-center text-sm text-zinc-500">No matching profiles. Try another search.</div>}
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-200"><strong>Design reminder:</strong> Starter profiles are editable examples, not approved construction details. Confirm roof pitch, weathering, end dams, clearances, material compatibility and project requirements before fabrication.</div>
        </section>
        <aside className="border-t lg:border-t-0 lg:border-l border-zinc-800 bg-zinc-950/60 p-4 space-y-4 overflow-y-auto">
          <div><h3 className="font-semibold text-zinc-100">Current design</h3><p className="mt-1 text-xs text-zinc-400">{profile.name}</p></div>
          <div className="grid grid-cols-2 gap-2">{[['Profile legs',String(profile.segments.length)],['Thickness',`${profile.thickness} mm`],['Run length',`${profile.runLength} mm`],['Bend radius',`${profile.defaultRadius} mm`]].map(([k,v])=><div key={k} className="rounded-lg bg-zinc-800/80 p-3"><div className="text-[11px] text-zinc-400">{k}</div><div className="mt-1 text-base font-semibold text-zinc-100">{v}</div></div>)}</div>
          <button onClick={()=>{setCenterView('3d');onClose();}} className="w-full flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-3 text-sm font-semibold text-white hover:bg-sky-500"><Eye size={17}/> Inspect current design in 3D</button>
          <button onClick={saveCurrent} className="w-full flex items-center justify-center gap-2 rounded-lg bg-zinc-800 px-3 py-3 text-sm font-semibold text-zinc-100 hover:bg-zinc-700"><Save size={17}/> Save to profile library</button>
          <button onClick={exportProject} className="w-full flex items-center justify-center gap-2 rounded-lg bg-zinc-800 px-3 py-3 text-sm font-semibold text-zinc-100 hover:bg-zinc-700"><Download size={17}/> Export editable project</button>
          <input ref={fileRef} type="file" accept=".json,.smcad.json,application/json" className="hidden" onChange={e=>void importProject(e.target.files?.[0])}/>
          <button onClick={()=>fileRef.current?.click()} className="w-full flex items-center justify-center gap-2 rounded-lg border border-zinc-700 px-3 py-3 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"><FileUp size={17}/> Import project file</button>
          {notice && <div role="status" className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs leading-relaxed text-emerald-200"><PackageCheck size={15} className="inline mr-1.5"/>{notice}</div>}
          <p className="text-[11px] leading-relaxed text-zinc-500">Project files contain the current profile geometry and settings. This export does not include customer records, cloud synchronisation or a complete archive of every library item.</p>
        </aside>
      </div>
    </div>
  </div>;
}
