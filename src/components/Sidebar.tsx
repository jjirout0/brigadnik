import { Archive, Pencil, Plus, X } from 'lucide-react';
import { getJobColorStyle, Job, Shift } from '../types';
import { formatCurrencyCZK, formatHours } from '../utils/calculations';

interface SidebarProps {
  jobs: Job[];
  monthShifts: Shift[];
  selectedJobId: string | 'all';
  onSelectJob: (jobId: string | 'all') => void;
  onAddJob: () => void;
  onEditJob: (job: Job) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  jobs,
  monthShifts,
  selectedJobId,
  onSelectJob,
  onAddJob,
  onEditJob,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const activeJobs = jobs.filter((j) => !j.archived);
  const archivedJobs = jobs.filter((j) => j.archived);

  const statsByJob = new Map<string, { hours: number; earnings: number; count: number }>();
  let totalHours = 0;
  let totalEarnings = 0;

  for (const shift of monthShifts) {
    totalHours += shift.hours;
    totalEarnings += shift.earnings;
    const prev = statsByJob.get(shift.jobId) ?? { hours: 0, earnings: 0, count: 0 };
    statsByJob.set(shift.jobId, {
      hours: prev.hours + shift.hours,
      earnings: prev.earnings + shift.earnings,
      count: prev.count + 1,
    });
  }

  const handleSelect = (id: string | 'all') => {
    onSelectJob(id);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
        <span className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
          Brigádník
        </span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
          aria-label="Zavřít panel brigád"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <div className="px-2 mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Přehled</span>
        </div>

        <button
          type="button"
          onClick={() => handleSelect('all')}
          className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors mb-4 cursor-pointer ${
            selectedJobId === 'all'
              ? 'bg-slate-900 text-white'
              : 'text-slate-700 hover:bg-slate-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium truncate">Všechny brigády</span>
            <span
              className={`font-mono tabular-nums text-xs font-semibold whitespace-nowrap ${
                selectedJobId === 'all' ? 'text-emerald-300' : 'text-slate-900'
              }`}
            >
              {formatCurrencyCZK(totalEarnings)}
            </span>
          </div>
          <div
            className={`text-xs font-mono tabular-nums mt-0.5 ${
              selectedJobId === 'all' ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            {formatHours(totalHours)} · {monthShifts.length}{' '}
            {monthShifts.length === 1 ? 'směna' : monthShifts.length >= 2 && monthShifts.length <= 4 ? 'směny' : 'směn'}
          </div>
        </button>

        <div className="px-2 mb-2 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Moje brigády</span>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onAddJob();
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Přidat
          </button>
        </div>

        {activeJobs.length === 0 ? (
          <div className="px-3 py-5 text-center border border-dashed border-slate-200 rounded-lg">
            <p className="text-xs text-slate-500 mb-3">Zatím nemáš přidanou žádnou brigádu.</p>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onAddJob();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Přidat první brigádu
            </button>
          </div>
        ) : (
          <ul className="space-y-1">
            {activeJobs.map((job) => {
              const color = getJobColorStyle(job.color);
              const stats = statsByJob.get(job.id) ?? { hours: 0, earnings: 0, count: 0 };
              const isSelected = selectedJobId === job.id;

              return (
                <li key={job.id} className="group relative flex items-center">
                  <button
                    type="button"
                    onClick={() => handleSelect(job.id)}
                    className={`flex-1 min-w-0 text-left px-3 py-2.5 pr-9 rounded-lg transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-100 text-slate-900' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-sm shrink-0 ${color.swatch}`}
                          aria-hidden="true"
                        />
                        <span className="text-sm font-medium truncate">{job.name}</span>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrencyCZK(stats.earnings)}
                      </span>
                    </div>
                    <div className="mt-0.5 pl-4.5 text-xs text-slate-500 font-mono tabular-nums truncate">
                      {formatHours(stats.hours)} · {formatCurrencyCZK(job.hourlyRate)}/h
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onCloseMobile();
                      onEditJob(job);
                    }}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-200/70 rounded-md opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                    aria-label={`Upravit brigádu ${job.name}`}
                    title="Upravit brigádu"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {archivedJobs.length > 0 && (
          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="px-2 mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-400">
              <Archive className="w-3.5 h-3.5" />
              <span>Archivované</span>
            </div>
            <ul className="space-y-1">
              {archivedJobs.map((job) => {
                const stats = statsByJob.get(job.id) ?? { hours: 0, earnings: 0, count: 0 };
                const isSelected = selectedJobId === job.id;
                return (
                  <li key={job.id} className="group relative flex items-center">
                    <button
                      type="button"
                      onClick={() => handleSelect(job.id)}
                      className={`flex-1 min-w-0 text-left px-3 py-2 pr-9 rounded-lg transition-colors cursor-pointer ${
                        isSelected ? 'bg-slate-100 text-slate-800' : 'text-slate-500 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium truncate">{job.name}</span>
                        <span className="font-mono tabular-nums text-xs whitespace-nowrap">
                          {formatCurrencyCZK(stats.earnings)}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseMobile();
                        onEditJob(job);
                      }}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                      aria-label={`Upravit archivovanou brigádu ${job.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-slate-200">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onAddJob();
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nová brigáda
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-66 shrink-0 h-screen sticky top-0">{content}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">{content}</aside>
        </div>
      )}
    </>
  );
}
