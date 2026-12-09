import { useMemo, useState } from 'react';
import { ArrowUpDown, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { getJobColorStyle, Job, Shift } from '../types';
import { formatCurrencyCZK, formatDateShortCZ, formatHours } from '../utils/calculations';

interface ShiftTableProps {
  shifts: Shift[];
  jobsById: Map<string, Job>;
  canAddShift: boolean;
  onAddShift: () => void;
  onEditShift: (shift: Shift) => void;
  onDeleteShift: (shiftId: string) => Promise<void>;
}

export function ShiftTable({
  shifts,
  jobsById,
  canAddShift,
  onAddShift,
  onEditShift,
  onDeleteShift,
}: ShiftTableProps) {
  const [search, setSearch] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const filteredShifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = shifts.filter((s) => {
      if (!q) return true;
      const jobName = jobsById.get(s.jobId)?.name.toLowerCase() ?? '';
      return (
        jobName.includes(q) ||
        s.note.toLowerCase().includes(q) ||
        s.date.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const cmp = a.date.localeCompare(b.date);
      if (cmp !== 0) return sortAsc ? cmp : -cmp;
      return sortAsc
        ? (a.startTime || '').localeCompare(b.startTime || '')
        : (b.startTime || '').localeCompare(a.startTime || '');
    });
  }, [shifts, jobsById, search, sortAsc]);

  const totalHours = filteredShifts.reduce((acc, s) => acc + s.hours, 0);
  const totalEarnings = filteredShifts.reduce((acc, s) => acc + s.earnings, 0);

  const handleConfirmDelete = async (shiftId: string) => {
    setDeletingId(shiftId);
    try {
      await onDeleteShift(shiftId);
      setConfirmId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-slate-900">Seznam směn</h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filteredShifts.length}{' '}
            {filteredShifts.length === 1
              ? 'záznam'
              : filteredShifts.length >= 2 && filteredShifts.length <= 4
                ? 'záznamy'
                : 'záznamů'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Hledat brigádu nebo poznámku…"
              className="w-full pl-8 pr-3 py-1.5 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-emerald-600"
            />
          </div>

          <button
            type="button"
            onClick={() => setSortAsc((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            title="Změnit řazení podle data"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            {sortAsc ? 'Od nejstarší' : 'Od nejnovější'}
          </button>
        </div>
      </div>

      {filteredShifts.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700 mb-1">
            {shifts.length === 0
              ? 'V tomto měsíci zatím nemáš zapsané žádné směny'
              : 'Žádná směna neodpovídá hledanému výrazu'}
          </p>
          <p className="text-xs text-slate-500 mb-4">
            {shifts.length === 0
              ? 'Klikni na den v kalendáři nebo zapiš novou směnu tlačítkem níže.'
              : 'Zkus upravit vyhledávání nebo zobrazit všechny brigády.'}
          </p>
          {shifts.length === 0 && canAddShift && (
            <button
              type="button"
              onClick={onAddShift}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Zapsat první směnu
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 sm:px-5 whitespace-nowrap">Datum</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Brigáda</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Čas / Pauza</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Hodiny</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Sazba</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Výdělek</th>
                <th className="py-2.5 px-4 sm:px-5 text-right whitespace-nowrap">Akce</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredShifts.map((shift) => {
                const job = jobsById.get(shift.jobId);
                const color = getJobColorStyle(job?.color);
                const isConfirming = confirmId === shift.id;

                return (
                  <tr key={shift.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 sm:px-5 whitespace-nowrap font-mono tabular-nums text-xs text-slate-700">
                      {formatDateShortCZ(shift.date)}
                    </td>
                    <td className="py-3 px-4 max-w-56">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-xs shrink-0 ${color.swatch}`}
                          aria-hidden="true"
                        />
                        <span className="font-medium text-slate-900 truncate">
                          {job?.name ?? 'Neznámá brigáda'}
                        </span>
                      </div>
                      {shift.note && (
                        <div className="text-xs text-slate-500 truncate pl-4 mt-0.5">
                          {shift.note}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-xs text-slate-600 font-mono tabular-nums">
                      {shift.entryMode === 'range' && shift.startTime && shift.endTime ? (
                        <span>
                          {shift.startTime}–{shift.endTime}
                          {shift.breakMinutes > 0 ? ` · −${shift.breakMinutes} min` : ''}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-sans">Přímý zápis</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap font-mono tabular-nums text-xs text-slate-800">
                      {formatHours(shift.hours)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap font-mono tabular-nums text-xs text-slate-600">
                      {formatCurrencyCZK(shift.hourlyRate)}/h
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap font-mono tabular-nums text-sm font-semibold text-emerald-700">
                      {formatCurrencyCZK(shift.earnings)}
                    </td>
                    <td className="py-3 px-4 sm:px-5 text-right whitespace-nowrap">
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Ne
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === shift.id}
                            onClick={() => handleConfirmDelete(shift.id)}
                            className="px-2 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded cursor-pointer"
                          >
                            Smazat
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditShift(shift)}
                            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            aria-label="Upravit směnu"
                            title="Upravit směnu"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId(shift.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                            aria-label="Smazat směnu"
                            title="Smazat směnu"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50/80">
                <td colSpan={3} className="py-3 px-4 sm:px-5 text-xs font-semibold text-slate-700">
                  Celkem za zobrazené směny
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                  {formatHours(totalHours)}
                </td>
                <td className="py-3 px-4" />
                <td className="py-3 px-4 text-right font-mono tabular-nums text-sm font-bold text-emerald-700 whitespace-nowrap">
                  {formatCurrencyCZK(totalEarnings)}
                </td>
                <td className="py-3 px-4 sm:px-5" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
