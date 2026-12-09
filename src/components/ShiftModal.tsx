import React, { useEffect, useMemo, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { EntryMode, Job, Shift, ShiftInput, VALIDATION_LIMITS } from '../types';
import {
  calculateEarnings,
  calculateRangeHours,
  formatCurrencyCZK,
  formatHours,
  getTodayISO,
  parseDecimalInput,
} from '../utils/calculations';

interface ShiftModalProps {
  open: boolean;
  jobs: Job[];
  editingShift: Shift | null;
  defaultDate: string | null;
  defaultJobId: string | null;
  onClose: () => void;
  onSave: (input: ShiftInput, existingId?: string) => Promise<void>;
  onDelete: (shiftId: string) => Promise<void>;
}

export function ShiftModal({
  open,
  jobs,
  editingShift,
  defaultDate,
  defaultJobId,
  onClose,
  onSave,
  onDelete,
}: ShiftModalProps) {
  const selectableJobs = useMemo(() => {
    return jobs.filter((j) => !j.archived || j.id === editingShift?.jobId);
  }, [jobs, editingShift]);

  const [jobId, setJobId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [entryMode, setEntryMode] = useState<EntryMode>('hours');
  const [hoursText, setHoursText] = useState('8');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('16:30');
  const [breakText, setBreakText] = useState('30');
  const [rateText, setRateText] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (editingShift) {
      setJobId(editingShift.jobId);
      setDate(editingShift.date);
      setEntryMode(editingShift.entryMode);
      setHoursText(String(editingShift.hours).replace('.', ','));
      setStartTime(editingShift.startTime || '08:00');
      setEndTime(editingShift.endTime || '16:30');
      setBreakText(String(editingShift.breakMinutes ?? 0));
      setRateText(String(editingShift.hourlyRate));
      setNote(editingShift.note || '');
    } else {
      const initialJob =
        selectableJobs.find((j) => j.id === defaultJobId) ?? selectableJobs[0] ?? null;
      setJobId(initialJob?.id ?? '');
      setDate(defaultDate || getTodayISO());
      setEntryMode('hours');
      setHoursText('8');
      setStartTime('08:00');
      setEndTime('16:30');
      setBreakText('30');
      setRateText(initialJob ? String(initialJob.hourlyRate) : '');
      setNote('');
    }
    setError(null);
    setConfirmDelete(false);
  }, [open, editingShift, defaultDate, defaultJobId, selectableJobs]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleJobChange = (nextJobId: string) => {
    setJobId(nextJobId);
    const chosen = jobs.find((j) => j.id === nextJobId);
    if (chosen) {
      setRateText(String(chosen.hourlyRate));
    }
  };

  const rangeCalc = useMemo(() => {
    const breakMins = Number(breakText.trim() === '' ? '0' : breakText);
    return calculateRangeHours(startTime, endTime, Number.isFinite(breakMins) ? breakMins : 0);
  }, [startTime, endTime, breakText]);

  const computedHours = useMemo(() => {
    if (entryMode === 'hours') {
      const parsed = parseDecimalInput(hoursText);
      return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) / 100 : 0;
    }
    return rangeCalc?.hours ?? 0;
  }, [entryMode, hoursText, rangeCalc]);

  const parsedRate = parseDecimalInput(rateText);
  const previewEarnings = calculateEarnings(computedHours, parsedRate);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!jobId) {
      setError('Vyber brigádu.');
      return;
    }

    if (!VALIDATION_LIMITS.DATE_PATTERN.test(date)) {
      setError('Zadej platné datum směny.');
      return;
    }

    const breakMinutes = entryMode === 'range' ? Math.round(Number(breakText || '0')) : 0;
    if (
      entryMode === 'range' &&
      (!Number.isFinite(breakMinutes) ||
        breakMinutes < VALIDATION_LIMITS.BREAK_MINUTES_MIN ||
        breakMinutes > VALIDATION_LIMITS.BREAK_MINUTES_MAX)
    ) {
      setError('Pauza musí být v rozmezí 0 až 720 minut.');
      return;
    }

    if (
      !Number.isFinite(computedHours) ||
      computedHours < VALIDATION_LIMITS.SHIFT_HOURS_MIN ||
      computedHours > VALIDATION_LIMITS.SHIFT_HOURS_MAX
    ) {
      setError(
        entryMode === 'range'
          ? 'Čistá doba směny po odečtení pauzy musí být větší než 0 a nejvýše 24 hodin.'
          : 'Zadej odpracované hodiny v rozmezí 0,01 až 24 hodin.'
      );
      return;
    }

    if (
      !Number.isFinite(parsedRate) ||
      parsedRate < VALIDATION_LIMITS.HOURLY_RATE_MIN ||
      parsedRate > VALIDATION_LIMITS.HOURLY_RATE_MAX
    ) {
      setError('Zadej platnou hodinovou sazbu v Kč.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          jobId,
          date,
          entryMode,
          startTime: entryMode === 'range' ? startTime : '',
          endTime: entryMode === 'range' ? endTime : '',
          breakMinutes,
          hours: computedHours,
          hourlyRate: parsedRate,
          note: note.trim(),
        },
        editingShift?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Směnu se nepodařilo uložit.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!editingShift) return;
    setSaving(true);
    setError(null);
    try {
      await onDelete(editingShift.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Směnu se nepodařilo smazat.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shift-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <h2 id="shift-modal-title" className="text-base font-bold text-slate-900">
            {editingShift ? 'Upravit směnu' : 'Zapsat směnu'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            aria-label="Zavřít"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="shift-job" className="block text-sm font-medium text-slate-700 mb-1.5">
                Brigáda
              </label>
              <select
                id="shift-job"
                value={jobId}
                onChange={(e) => handleJobChange(e.target.value)}
                className="w-full px-3 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              >
                {selectableJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.name} ({j.hourlyRate} Kč/h)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="shift-date" className="block text-sm font-medium text-slate-700 mb-1.5">
                Datum
              </label>
              <input
                id="shift-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 font-mono tabular-nums text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 mb-1.5">
              Způsob zadání odpracovaného času
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setEntryMode('hours')}
                className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  entryMode === 'hours'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Počet hodin
              </button>
              <button
                type="button"
                onClick={() => setEntryMode('range')}
                className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  entryMode === 'range'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Čas od–do + pauza
              </button>
            </div>
          </div>

          {entryMode === 'hours' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="shift-hours" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Odpracované hodiny
                </label>
                <div className="relative">
                  <input
                    id="shift-hours"
                    type="text"
                    inputMode="decimal"
                    value={hoursText}
                    onChange={(e) => setHoursText(e.target.value)}
                    placeholder="7,5"
                    className="w-full px-3.5 py-2.5 pr-12 font-mono tabular-nums text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500 pointer-events-none">
                    hod
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="shift-rate" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Hodinová sazba pro tuto směnu
                </label>
                <div className="relative">
                  <input
                    id="shift-rate"
                    type="text"
                    inputMode="decimal"
                    value={rateText}
                    onChange={(e) => setRateText(e.target.value)}
                    placeholder="185"
                    className="w-full px-3.5 py-2.5 pr-14 font-mono tabular-nums text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500 pointer-events-none">
                    Kč/h
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="shift-start" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Začátek
                  </label>
                  <input
                    id="shift-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2.5 font-mono tabular-nums text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="shift-end" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Konec
                  </label>
                  <input
                    id="shift-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2.5 font-mono tabular-nums text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label htmlFor="shift-break" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Pauza (min)
                  </label>
                  <input
                    id="shift-break"
                    type="number"
                    min={0}
                    max={720}
                    step={5}
                    value={breakText}
                    onChange={(e) => setBreakText(e.target.value)}
                    className="w-full px-3 py-2.5 font-mono tabular-nums text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="shift-rate-range" className="block text-sm font-medium text-slate-700 mb-1.5">
                    Hodinová sazba pro tuto směnu
                  </label>
                  <div className="relative">
                    <input
                      id="shift-rate-range"
                      type="text"
                      inputMode="decimal"
                      value={rateText}
                      onChange={(e) => setRateText(e.target.value)}
                      placeholder="185"
                      className="w-full px-3.5 py-2.5 pr-14 font-mono tabular-nums text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500 pointer-events-none">
                      Kč/h
                    </span>
                  </div>
                </div>

                <div className="text-xs text-slate-500 pb-2.5">
                  {rangeCalc?.isOvernight
                    ? 'Směna přes půlnoc — délka je započítána automaticky.'
                    : 'Čistý čas = rozdíl času minus pauza.'}
                </div>
              </div>
            </div>
          )}

          <div>
            <label htmlFor="shift-note" className="block text-sm font-medium text-slate-700 mb-1.5">
              Poznámka <span className="text-slate-400 font-normal">(volitelné)</span>
            </label>
            <input
              id="shift-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={VALIDATION_LIMITS.SHIFT_NOTE_MAX}
              placeholder="např. Ranní směna, inventura, záskok"
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>

          <div className="px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-500">Vypočítaný výdělek za směnu</div>
              <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                {formatHours(computedHours)} × {Number.isFinite(parsedRate) && parsedRate > 0 ? `${parsedRate} Kč/h` : '0 Kč/h'}
              </div>
            </div>
            <div className="font-mono tabular-nums text-xl font-semibold text-emerald-700 whitespace-nowrap">
              {formatCurrencyCZK(previewEarnings)}
            </div>
          </div>

          {error && (
            <div role="alert" className="px-3.5 py-2.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          {editingShift && confirmDelete && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-center justify-between gap-3">
              <span className="text-xs text-rose-800">Opravdu smazat tuto směnu?</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  Ne
                </button>
                <button
                  type="button"
                  onClick={handleDeleteClick}
                  disabled={saving}
                  className="px-2.5 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                >
                  Ano, smazat
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-between gap-3">
            <div>
              {editingShift && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Smazat směnu
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Zrušit
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                {saving ? 'Ukládám…' : editingShift ? 'Uložit změny' : 'Uložit směnu'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
