import { useState, useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { saveJob, loadJobs } from '../core/profile/library';
import { openOrderSheet } from '../core/profile/orderSheet';
import { estimateCost, DEFAULT_RATES } from '../core/profile/costing';
import { totalFoldCount } from '../core/profile/geometry';
import { Briefcase, Printer, Save } from 'lucide-react';
import { inputClass, sectionClass, sectionTitleClass } from './ui';

export function JobMetaPanel() {
  const profile = useAppStore((s) => s.profile);
  const [jobName, setJobName] = useState(profile.name);
  const [customer, setCustomer] = useState('');
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState(profile.notes || '');
  const [priceKg, setPriceKg] = useState(DEFAULT_RATES.perKg);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    setJobName(profile.name);
    setNotes(profile.notes || '');
  }, [profile.id, profile.name]);

  const folds = totalFoldCount(profile);
  const cost = estimateCost(
    profile,
    qty,
    { ...DEFAULT_RATES, perKg: priceKg },
    folds
  );

  return (
    <section className={sectionClass}>
      <h3 className={sectionTitleClass + " flex items-center gap-1.5"}>
        <Briefcase size={12} className="text-sky-400" />
        Job / quote
      </h3>
      <label className="block">
        <span className="text-xs text-zinc-400">Job name</span>
        <input value={jobName} onChange={(e) => setJobName(e.target.value)} className={inputClass} />
      </label>
      <label className="block">
        <span className="text-xs text-zinc-400">Customer</span>
        <input value={customer} onChange={(e) => setCustomer(e.target.value)} className={inputClass} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-xs text-zinc-400">Qty</span>
          <input
            type="number"
            min={1}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
            className={inputClass}
          />
        </label>
        <label className="block">
          <span className="text-xs text-zinc-400">$/kg material</span>
          <input
            type="number"
            step="0.1"
            value={priceKg}
            onChange={(e) => setPriceKg(Number(e.target.value))}
            className={inputClass}
          />
        </label>
      </div>
      <label className="block">
        <span className="text-xs text-zinc-400">Notes</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className={inputClass + ' resize-none'}
        />
      </label>

      <div className="rounded-lg bg-zinc-900/60 border border-zinc-800 p-2.5 text-xs text-zinc-400 space-y-0.5">
        <div className="flex justify-between">
          <span>Mass × qty</span>
          <span className="text-zinc-200 tabular-nums">{cost.massKg} kg</span>
        </div>
        <div className="flex justify-between">
          <span>Material</span>
          <span className="text-zinc-200 tabular-nums">${cost.materialCost.toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span>Process (folds)</span>
          <span className="text-zinc-200 tabular-nums">${cost.processCost.toFixed(2)}</span>
        </div>
        <div className="flex justify-between font-medium text-sky-300 border-t border-zinc-800 pt-1">
          <span>Est. total</span>
          <span className="tabular-nums">${cost.total.toFixed(2)}</span>
        </div>
        <div className="text-[10px] text-zinc-500">
          ~${cost.perPiece.toFixed(2)} / pc · indicative only
        </div>
      </div>

      <div className="flex gap-1.5">
        <button
          onClick={() => {
            saveJob(profile, {
              name: jobName || profile.name,
              customer,
              notes,
              qty,
            });
            setStatus('Job saved');
          }}
          className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-sm min-h-[36px]"
        >
          <Save size={14} /> Save job
        </button>
        <button
          onClick={() =>
            openOrderSheet(profile, {
              jobName: jobName || profile.name,
              customer,
              notes,
              qty,
            })
          }
          className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-sm min-h-[36px]"
        >
          <Printer size={14} /> Order sheet
        </button>
      </div>
      {status && <p className="text-[10px] text-zinc-500">{status}</p>}
    </section>
  );
}
