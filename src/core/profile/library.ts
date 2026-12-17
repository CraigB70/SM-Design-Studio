import type { ProfilePart } from './types';
import { createDemoProfile, createEmptyProfile } from './types';

const LIBRARY_KEY = 'sheetmetal-cad.profile-library';
const JOBS_KEY = 'sheetmetal-cad.jobs';
const LAST_KEY = 'sheetmetal-cad.last-profile';

export interface LibraryEntry {
  id: string;
  name: string;
  savedAt: number;
  profile: ProfilePart;
}

export interface JobEntry {
  id: string;
  name: string;
  customer?: string;
  notes?: string;
  qty: number;
  savedAt: number;
  profile: ProfilePart;
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function normalizeProfile(p: ProfilePart): ProfilePart {
  return {
    ...p,
    lengthMode: p.lengthMode ?? 'flange',
    materialId: p.materialId,
    hemStart: p.hemStart ?? { type: 'none', length: 0, side: 1 },
    hemEnd: p.hemEnd ?? { type: 'none', length: 0, side: 1 },
    kFactor: p.kFactor ?? 0.38,
    defaultRadius: p.defaultRadius ?? p.thickness ?? 0.55,
    segments: Array.isArray(p.segments) ? p.segments : [],
  };
}

export function loadLibrary(): LibraryEntry[] {
  return safeParse<LibraryEntry[]>(localStorage.getItem(LIBRARY_KEY), []).map((e) => ({
    ...e,
    profile: normalizeProfile(e.profile),
  }));
}


export function saveToLibrary(profile: ProfilePart, name?: string): LibraryEntry[] {
  const list = loadLibrary();
  const entry: LibraryEntry = {
    id: crypto.randomUUID(),
    name: name || profile.name || 'Untitled',
    savedAt: Date.now(),
    profile: { ...profile, id: crypto.randomUUID() },
  };
  const next = [entry, ...list].slice(0, 50);
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
  return next;
}

export function deleteFromLibrary(id: string): LibraryEntry[] {
  const next = loadLibrary().filter((e) => e.id !== id);
  localStorage.setItem(LIBRARY_KEY, JSON.stringify(next));
  return next;
}

export function loadJobs(): JobEntry[] {
  return safeParse<JobEntry[]>(localStorage.getItem(JOBS_KEY), []).map((e) => ({
    ...e,
    profile: normalizeProfile(e.profile),
  }));
}


export function saveJob(
  profile: ProfilePart,
  meta: { name: string; customer?: string; notes?: string; qty?: number }
): JobEntry[] {
  const list = loadJobs();
  const entry: JobEntry = {
    id: crypto.randomUUID(),
    name: meta.name || profile.name,
    customer: meta.customer,
    notes: meta.notes,
    qty: meta.qty ?? 1,
    savedAt: Date.now(),
    profile: { ...profile, id: crypto.randomUUID() },
  };
  const next = [entry, ...list].slice(0, 100);
  localStorage.setItem(JOBS_KEY, JSON.stringify(next));
  return next;
}

export function deleteJob(id: string): JobEntry[] {
  const next = loadJobs().filter((e) => e.id !== id);
  localStorage.setItem(JOBS_KEY, JSON.stringify(next));
  return next;
}

export function persistLastProfile(profile: ProfilePart) {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify(profile));
  } catch {
    /* quota */
  }
}


export function loadLastProfile(): ProfilePart | null {
  const p = safeParse<ProfilePart | null>(localStorage.getItem(LAST_KEY), null);
  return p ? normalizeProfile(p) : null;
}


export function ensureStarterLibrary(): LibraryEntry[] {
  const list = loadLibrary();
  if (list.length > 0) return list;
  const demo = createDemoProfile();
  const empty = createEmptyProfile('Simple Z');
  empty.segments = [
    { id: crypto.randomUUID(), length: 20, bendAngle: 90, label: 'A' },
    { id: crypto.randomUUID(), length: 60, bendAngle: 90, label: 'B' },
    { id: crypto.randomUUID(), length: 20, bendAngle: 180, label: 'C' },
  ];
  saveToLibrary(demo, 'Apron Flashing');
  saveToLibrary(empty, 'Simple Z');
  return loadLibrary();
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  library: LibraryEntry[];
  jobs: JobEntry[];
  lastProfile: ProfilePart | null;
}

export function buildBackup(): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    library: loadLibrary(),
    jobs: loadJobs(),
    lastProfile: loadLastProfile(),
  };
}

export function downloadBackup() {
  const payload = buildBackup();
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sheetmetal-cad-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function restoreBackup(json: string): {
  ok: boolean;
  message: string;
  library: LibraryEntry[];
  jobs: JobEntry[];
  lastProfile: ProfilePart | null;
} {
  try {
    const data = JSON.parse(json) as BackupPayload;
    if (!data || data.version !== 1) {
      return {
        ok: false,
        message: 'Unsupported or invalid backup file.',
        library: loadLibrary(),
        jobs: loadJobs(),
        lastProfile: loadLastProfile(),
      };
    }
    const library = Array.isArray(data.library) ? data.library : [];
    const jobs = Array.isArray(data.jobs) ? data.jobs : [];
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
    localStorage.setItem(JOBS_KEY, JSON.stringify(jobs));
    if (data.lastProfile) {
      localStorage.setItem(LAST_KEY, JSON.stringify(data.lastProfile));
    }
    return {
      ok: true,
      message: `Restored ${library.length} shapes and ${jobs.length} jobs.`,
      library,
      jobs,
      lastProfile: data.lastProfile ?? null,
    };
  } catch {
    return {
      ok: false,
      message: 'Could not read backup JSON.',
      library: loadLibrary(),
      jobs: loadJobs(),
      lastProfile: loadLastProfile(),
    };
  }
}
