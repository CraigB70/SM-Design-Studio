import { useAppStore, type WorkflowStep } from '../store/useAppStore';
import clsx from 'clsx';
import { Pencil, Settings2, CheckCircle2, Share2 } from 'lucide-react';

const STEPS: {
  id: WorkflowStep;
  label: string;
  short: string;
  icon: typeof Pencil;
  flashingHint: string;
  tileHint: string;
}[] = [
  {
    id: 'draw',
    label: 'Draw',
    short: '1',
    icon: Pencil,
    flashingHint: 'Shape the profile',
    tileHint: 'Module size & steps',
  },
  {
    id: 'spec',
    label: 'Spec',
    short: '2',
    icon: Settings2,
    flashingHint: 'Material, run & hems',
    tileHint: 'Interlocks & thickness',
  },
  {
    id: 'check',
    label: 'Check',
    short: '3',
    icon: CheckCircle2,
    flashingHint: 'Girth, folds & limits',
    tileHint: 'Blank & layout',
  },
  {
    id: 'output',
    label: 'Output',
    short: '4',
    icon: Share2,
    flashingHint: 'DXF, job & library',
    tileHint: 'Export blank DXF',
  },
];

export function WorkflowRail() {
  const step = useAppStore((s) => s.step);
  const setStep = useAppStore((s) => s.setStep);
  const productKind = useAppStore((s) => s.productKind);
  const idx = STEPS.findIndex((s) => s.id === step);

  return (
    <nav
      className="flex items-center gap-0.5 sm:gap-1 px-1.5 py-1 bg-zinc-900/95 border-b border-zinc-800 overflow-x-auto shrink-0"
      aria-label="Workflow steps"
    >
      {STEPS.map((s, i) => {
        const Icon = s.icon;
        const active = s.id === step;
        const done = i < idx;
        const hint = productKind === 'tile' ? s.tileHint : s.flashingHint;
        return (
          <button
            key={s.id}
            onClick={() => setStep(s.id)}
            className={clsx(
              'flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium transition min-h-[40px] whitespace-nowrap',
              active && 'bg-sky-600 text-white shadow-sm shadow-sky-900/40',
              !active && done && 'text-sky-300/90 hover:bg-zinc-800',
              !active && !done && 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'
            )}
            title={hint}
          >
            <span
              className={clsx(
                'w-5 h-5 rounded-full text-[11px] flex items-center justify-center font-semibold shrink-0',
                active ? 'bg-white/20' : done ? 'bg-sky-900/80 text-sky-300' : 'bg-zinc-800'
              )}
            >
              {done && !active ? '✓' : s.short}
            </span>
            <Icon size={14} className="hidden sm:block opacity-80 shrink-0" />
            <span className="hidden xs:inline sm:inline">{s.label}</span>
            <span className="sm:hidden">{s.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
