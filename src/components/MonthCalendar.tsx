import { Plus } from 'lucide-react';
import { getJobColorStyle, Job, Shift } from '../types';
import {
  buildMonthGrid,
  CALENDAR_WEEKDAYS,
  formatCurrencyCZK,
  formatHours,
} from '../utils/calculations';

interface MonthCalendarProps {
  year: number;
  monthIndex: number;
  shifts: Shift[];
  jobsById: Map<string, Job>;
  canAddShift: boolean;
  onAddShiftForDate: (date: string) => void;
  onEditShift: (shift: Shift) => void;
}

export function MonthCalendar({
  year,
  monthIndex,
  shifts,
  jobsById,
  canAddShift,
  onAddShiftForDate,
  onEditShift,
}: MonthCalendarProps) {
  const cells = buildMonthGrid(year, monthIndex);

  const shiftsByDate = new Map<string, Shift[]>();
  for (const shift of shifts) {
    const list = shiftsByDate.get(shift.date) ?? [];
    list.push(shift);
    shiftsByDate.set(shift.date, list);
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/70">
        {CALENDAR_WEEKDAYS.map((day, idx) => (
          <div
            key={day}
            className={`px-2 sm:px-3 py-2.5 text-xs font-semibold text-center sm:text-left ${
              idx >= 5 ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 border-b border-slate-200 -mb-px">
        {cells.map((cell) => {
          const dayShifts = shiftsByDate.get(cell.date) ?? [];
          const dayTotal = dayShifts.reduce((acc, s) => acc + s.earnings, 0);

          return (
            <div
              key={cell.date}
              className={`group min-h-24 sm:min-h-28 p-1.5 sm:p-2 flex flex-col justify-between transition-colors ${
                cell.inCurrentMonth ? 'bg-white' : 'bg-slate-50/70'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1.5">
                  <span
                    className={`inline-flex items-center justify-center text-xs font-mono tabular-nums ${
                      cell.isToday
                        ? 'w-6 h-6 rounded-md bg-emerald-600 text-white font-semibold'
                        : cell.inCurrentMonth
                          ? 'text-slate-700 font-medium px-1'
                          : 'text-slate-400 px-1'
                    }`}
                  >
                    {cell.dayNumber}
                  </span>

                  {canAddShift && (
                    <button
                      type="button"
                      onClick={() => onAddShiftForDate(cell.date)}
                      className="p-1 text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 rounded opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                      aria-label={`Přidat směnu pro ${cell.date}`}
                      title="Přidat směnu v tento den"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  {dayShifts.map((shift) => {
                    const job = jobsById.get(shift.jobId);
                    const color = getJobColorStyle(job?.color);
                    return (
                      <button
                        key={shift.id}
                        type="button"
                        onClick={() => onEditShift(shift)}
                        className={`w-full text-left px-1.5 py-1 rounded-md ${color.softBg} ${color.softText} hover:brightness-95 transition-all cursor-pointer`}
                        title={`${job?.name ?? 'Brigáda'} · ${formatHours(shift.hours)} · ${formatCurrencyCZK(shift.earnings)}`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-1.5 h-1.5 rounded-xs shrink-0 ${color.swatch}`}
                            aria-hidden="true"
                          />
                          <span className="text-[11px] font-medium truncate">
                            {job?.name ?? 'Brigáda'}
                          </span>
                        </div>
                        <div className="hidden sm:flex items-center justify-between gap-1 pl-3 mt-0.5 font-mono tabular-nums text-[10px] opacity-85">
                          <span>{formatHours(shift.hours)}</span>
                          <span>{formatCurrencyCZK(shift.earnings)}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {dayShifts.length > 1 && (
                <div className="hidden sm:block mt-1.5 pt-1 border-t border-slate-100 text-right font-mono tabular-nums text-[10px] font-semibold text-slate-600">
                  {formatCurrencyCZK(dayTotal)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
