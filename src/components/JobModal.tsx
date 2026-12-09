import React, { useEffect, useState } from 'react';
import { Archive, ArchiveRestore, Trash2, X } from 'lucide-react';
import { JOB_COLORS, Job, JobColorKey, JobInput, VALIDATION_LIMITS } from '../types';
import { parseDecimalInput } from '../utils/calculations';

interface JobModalProps {
  open: boolean;
  editingJob: Job | null;
  relatedShiftCount: number;
  onClose: () => void;
  onSave: (input: JobInput, existingId?: string) => Promise<void>;
  onToggleArchive: (job: Job) => Promise<void>;
  onDelete: (job: Job) => Promise<void>;
}

export function JobModal({
  open,
  editingJob,
  relatedShiftCount,
  onClose,
  onSave,
  onToggleArchive,
  onDelete,
}: JobModalProps) {
  const [name, setName] = useState('');
  const [rateText, setRateText] = useState('');
  const [color, setColor] = useState<JobColorKey>('emerald');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingJob) {
      setName(editingJob.name);
      setRateText(String(editingJob.hourlyRate));
      setColor(editingJob.color);
    } else {
      setName('');
      setRateText('');
      setColor('emerald');
    }
    setError(null);
    setConfirmDelete(false);
  }, [open, editingJob]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmed = name.trim();
    if (trimmed.length < VALIDATION_LIMITS.JOB_NAME_MIN) {
      setError('Zadej název brigády.');
      return;
    }
    if (trimmed.length > VALIDATION_LIMITS.JOB_NAME_MAX) {
      setError(`Název brigády může mít nejvýše ${VALIDATION_LIMITS.JOB_NAME_MAX} znaků.`);
      return;
    }

    const parsedRate = parseDecimalInput(rateText);
    if (
      !Number.isFinite(parsedRate) ||
      parsedRate < VALIDATION_LIMITS.HOURLY_RATE_MIN ||
      parsedRate > VALIDATION_LIMITS.HOURLY_RATE_MAX
    ) {
      setError('Zadej platnou hodinovou sazbu v Kč (např. 185).');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: trimmed,
          hourlyRate: parsedRate,
          color,
          archived: editingJob?.archived ?? false,
        },
        editingJob?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Brigádu se nepodařilo uložit.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveClick = async () => {
    if (!editingJob) return;
    setSaving(true);
    setError(null);
    try {
      await onToggleArchive(editingJob);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nepodařilo se změnit stav brigády.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!editingJob) return;
    setSaving(true);
    setError(null);
    try {
      await onDelete(editingJob);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Brigádu se nepodařilo smazat.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="job-modal-title" className="text-base font-bold text-slate-900">
            {editingJob ? 'Upravit brigádu' : 'Nová brigáda'}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label htmlFor="job-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Název brigády
            </label>
            <input
              id="job-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={VALIDATION_LIMITS.JOB_NAME_MAX}
              placeholder="např. Kavárna Mlýn, Sklad e-shopu"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
            />
          </div>

          <div>
            <label htmlFor="job-rate" className="block text-sm font-medium text-slate-700 mb-1.5">
              Výchozí hodinová sazba (Kč / hod)
            </label>
            <div className="relative">
              <input
                id="job-rate"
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
            <p className="mt-1.5 text-xs text-slate-500">
              Při zapisování nové směny se tato sazba automaticky doplní. Starší směny se při její
              změně nepřepíší.
            </p>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 mb-2">Barevné rozlišení</span>
            <div className="flex flex-wrap gap-2.5">
              {JOB_COLORS.map((item) => {
                const selected = color === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setColor(item.key)}
                    title={item.label}
                    aria-label={item.label}
                    aria-pressed={selected}
                    className={`w-8 h-8 rounded-lg ${item.swatch} transition-transform cursor-pointer ${
                      selected ? `ring-2 ring-offset-2 ${item.ring} scale-105` : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {error && (
            <div role="alert" className="px-3.5 py-2.5 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
              {error}
            </div>
          )}

          {editingJob && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleArchiveClick}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                >
                  {editingJob.archived ? (
                    <>
                      <ArchiveRestore className="w-3.5 h-3.5" />
                      Obnovit z archivu
                    </>
                  ) : (
                    <>
                      <Archive className="w-3.5 h-3.5" />
                      Archivovat brigádu
                    </>
                  )}
                </button>

                {!confirmDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Smazat
                  </button>
                )}
              </div>

              {confirmDelete && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg space-y-2.5">
                  <p className="text-xs text-rose-800 leading-relaxed">
                    Opravdu smazat brigádu <strong>{editingJob.name}</strong>?
                    {relatedShiftCount > 0
                      ? ` Zároveň se trvale smaže ${relatedShiftCount} zapsaných směn. Pokud si chceš historii ponechat, použij raději Archivovat.`
                      : ' Tato akce je nevratná.'}
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                    >
                      Zrušit
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteClick}
                      disabled={saving}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md cursor-pointer"
                    >
                      Trvale smazat
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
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
              {saving ? 'Ukládám…' : editingJob ? 'Uložit změny' : 'Vytvořit brigádu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
