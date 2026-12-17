import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/useAppStore';
import {
  loadLibrary,
  saveToLibrary,
  deleteFromLibrary,
  loadJobs,
  saveJob,
  deleteJob,
  ensureStarterLibrary,
  persistLastProfile,
  downloadBackup,
  restoreBackup,
  type LibraryEntry,
  type JobEntry,
} from '../core/profile/library';
import { profileFromDxf } from '../core/profile/dxfImport';
import { openOrderSheet } from '../core/profile/orderSheet';
import { inputClass, sectionTitleClass } from './ui';
import {
  BookMarked,
  Briefcase,
  FileUp,
  Printer,
  Trash2,
  Save,
  Download,
  Upload,
} from 'lucide-react';

export function LibraryPanel() {
  const profile = useAppStore((s) => s.profile);
  const replaceProfile = useAppStore((s) => s.replaceProfile);
  const setProfileField = useAppStore((s) => s.setProfileField);

  const [library, setLibrary] = useState<LibraryEntry[]>([]);
  const [jobs, setJobs] = useState<JobEntry[]>([]);
  const [jobName, setJobName] = useState('');
  const [customer, setCustomer] = useState('');
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');
  const [tab, setTab] = useState<'library' | 'jobs'>('library');
  const [status, setStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLibrary(ensureStarterLibrary());
    setJobs(loadJobs());
  }, []);

  useEffect(() => {
    persistLastProfile(profile);
  }, [profile]);

    const onImportDxf = async (file: File) => {
    const text = await file.text();
    const imported = profileFromDxf(text, file.name.replace(/\.dxf$/i, ''));
    if (!imported) {
      setStatus('No usable LINE/LWPOLYLINE found in that DXF.');
      return;
    }
    replaceProfile(imported);
    setStatus(`Imported “${imported.name}”`);
  };

  const onRestoreBackup = async (file: File) => {
    const text = await file.text();
    const result = restoreBackup(text);
    setLibrary(result.library);
    setJobs(result.jobs);
    if (result.ok && result.lastProfile?.segments?.length) {
      replaceProfile(result.lastProfile);
    }
    setStatus(result.message);
  };

  return (
    <div className="space-y-3">
      <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-2">
        <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
          Save & Share
        </h3>

        <button
          onClick={() => {
            const name = prompt('Shape name', profile.name) || profile.name;
            setProfileField({ name });
            setLibrary(saveToLibrary({ ...profile, name }, name));
            setStatus(`Saved “${name}” to library`);
          }}
          className="w-full flex items-center justify-center gap-1.5 bg-zinc-700 hover:bg-zinc-600 text-sm py-2.5 rounded-lg min-h-[40px]"
        >
          <Save size={14} /> Save to shape library
        </button>

        <button
          onClick={() =>
            openOrderSheet(profile, {
              jobName: jobName || profile.name,
              customer,
              qty,
              notes,
            })
          }
          className="w-full flex items-center justify-center gap-1.5 bg-zinc-700 hover:bg-zinc-600 text-sm py-2.5 rounded-lg min-h-[40px]"
        >
          <Printer size={14} /> Order sheet (print / PDF)
        </button>

        <button
          onClick={() => fileRef.current?.click()}
          className="w-full flex items-center justify-center gap-1.5 bg-zinc-700 hover:bg-zinc-600 text-sm py-2.5 rounded-lg min-h-[40px]"
        >
          <FileUp size={14} /> Import DXF profile
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".dxf,text/plain"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onImportDxf(f);
            e.target.value = '';
          }}
        />

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            onClick={() => {
              downloadBackup();
              setStatus('Backup downloaded');
            }}
            className="flex items-center justify-center gap-1 bg-emerald-700/90 hover:bg-emerald-600 text-white text-xs py-2.5 rounded-lg min-h-[40px]"
          >
            <Download size={13} /> Backup
          </button>
          <button
            onClick={() => backupRef.current?.click()}
            className="flex items-center justify-center gap-1 bg-zinc-700 hover:bg-zinc-600 text-xs py-2.5 rounded-lg min-h-[40px]"
          >
            <Upload size={13} /> Restore
          </button>
          <input
            ref={backupRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onRestoreBackup(f);
              e.target.value = '';
            }}
          />
        </div>
        {status && (
          <p className="text-[11px] text-sky-400/90 leading-snug">{status}</p>
        )}
      </section>

      <section className="rounded-xl bg-zinc-800/40 border border-zinc-800 p-3 space-y-2">
        <h3 className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
          Save as Job
        </h3>
        <label className="block">
          <span className="text-xs text-zinc-400">Job name</span>
          <input
            value={jobName}
            onChange={(e) => setJobName(e.target.value)}
            placeholder={profile.name}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-xs text-zinc-400">Customer</span>
          <input value={customer} onChange={(e) => setCustomer(e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="text-xs text-zinc-400">Qty</span>
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Number(e.target.value) || 1)}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-xs text-zinc-400">Notes</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className={inputClass}
          />
        </label>
        <button
          onClick={() => {
            setJobs(
              saveJob(profile, {
                name: jobName || profile.name,
                customer,
                notes,
                qty,
              })
            );
            setTab('jobs');
            setStatus('Job saved');
          }}
          className="w-full flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white text-sm py-2.5 rounded-lg min-h-[40px]"
        >
          <Briefcase size={14} /> Save job
        </button>
      </section>

      <div className="flex gap-1 p-0.5 bg-zinc-800/80 rounded-lg">
        <button
          onClick={() => setTab('library')}
          className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-md text-xs font-medium min-h-[36px] ${
            tab === 'library' ? 'bg-zinc-700 text-white' : 'text-zinc-400'
          }`}
        >
          <BookMarked size={12} /> Shapes
        </button>
        <button
          onClick={() => setTab('jobs')}
          className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-md text-xs font-medium min-h-[36px] ${
            tab === 'jobs' ? 'bg-zinc-700 text-white' : 'text-zinc-400'
          }`}
        >
          <Briefcase size={12} /> Jobs
        </button>
      </div>

      <div className="space-y-1 max-h-40 overflow-y-auto">
        {tab === 'library' &&
          (library.length === 0 ? (
            <p className="text-xs text-zinc-500 px-1">No saved shapes yet.</p>
          ) : (
            library.map((e) => (
              <div
                key={e.id}
                className="flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-zinc-800/80 group"
              >
                <button
                  className="flex-1 text-left text-sm text-zinc-200 truncate min-h-[28px]"
                  onClick={() => {
                    replaceProfile({ ...e.profile, id: crypto.randomUUID() });
                    setStatus(`Loaded “${e.name}”`);
                  }}
                >
                  {e.name}
                </button>
                <button
                  className="text-zinc-500 hover:text-red-400 p-1"
                  onClick={() => setLibrary(deleteFromLibrary(e.id))}
                  aria-label="Delete shape"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          ))}

        {tab === 'jobs' &&
          (jobs.length === 0 ? (
            <p className="text-xs text-zinc-500 px-1">No jobs saved yet.</p>
          ) : (
            jobs.map((j) => (
              <div
                key={j.id}
                className="flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-zinc-800/80 group"
              >
                <button
                  className="flex-1 text-left min-w-0 min-h-[28px]"
                  onClick={() => {
                    replaceProfile({ ...j.profile, id: crypto.randomUUID() });
                    setJobName(j.name);
                    setCustomer(j.customer || '');
                    setQty(j.qty);
                    setNotes(j.notes || '');
                    setStatus(`Loaded job “${j.name}”`);
                  }}
                >
                  <div className="text-sm text-zinc-200 truncate">{j.name}</div>
                  <div className="text-[10px] text-zinc-500 truncate">
                    {j.customer ? `${j.customer} · ` : ''}qty {j.qty}
                  </div>
                </button>
                <button
                  className="text-zinc-500 hover:text-red-400 p-1"
                  onClick={() => setJobs(deleteJob(j.id))}
                  aria-label="Delete job"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))
          ))}
      </div>
    </div>
  );
}
