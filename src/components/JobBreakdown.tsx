import { getJobColorStyle, Job, Shift } from '../types';
import { formatCurrencyCZK, formatHours } from '../utils/calculations';

interface JobBreakdownProps {
  jobs: Job[];
  monthShifts: Shift[];
  selectedJobId: string | 'all';
  onSelectJob: (jobId: string | 'all') => void;
}

export function JobBreakdown({
  jobs,
  monthShifts,
  selectedJobId,
  onSelectJob,
}: JobBreakdownProps) {
  const totalsByJob = new Map<string, { hours: number; earnings: number; shifts: number }>();
  let grandEarnings = 0;

  for (const s of monthShifts) {
    grandEarnings += s.earnings;
    const prev = totalsByJob.get(s.jobId) ?? { hours: 0, earnings: 0, shifts: 0 };
    totalsByJob.set(s.jobId, {
      hours: prev.hours + s.hours,
      earnings: prev.earnings + s.earnings,
      shifts: prev.shifts + 1,
    });
  }

  const rows = jobs
    .map((job) => ({
      job,
      stats: totalsByJob.get(job.id) ?? { hours: 0, earnings: 0, shifts: 0 },
    }))
    .filter((r) => r.stats.shifts > 0 || !r.job.archived)
    .sort((a, b) => b.stats.earnings - a.stats.earnings);

  if (rows.length <= 1) return null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4 mb-3.5">
        <h3 className="text-sm font-semibold text-slate-900">Rozdělení výdělku podle brigád</h3>
        {selectedJobId !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectJob('all')}
            className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap cursor-pointer"
          >
            Zobrazit všechny
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-6 gap-y-3">
        {rows.map(({ job, stats }) => {
          const color = getJobColorStyle(job.color);
          const share = grandEarnings > 0 ? Math.round((stats.earnings / grandEarnings) * 100) : 0;
          const active = selectedJobId === job.id;

          return (
            <button
              key={job.id}
              type="button"
              onClick={() => onSelectJob(active ? 'all' : job.id)}
              className={`text-left py-2 px-3 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'border-slate-900 bg-slate-50'
                  : 'border-slate-100 hover:border-slate-300 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${color.swatch}`} aria-hidden="true" />
                  <span className="text-sm font-medium text-slate-900 truncate">{job.name}</span>
                </div>
                <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 whitespace-nowrap">
                  {formatCurrencyCZK(stats.earnings)}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-500 font-mono tabular-nums">
                <span>
                  {formatHours(stats.hours)} · {stats.shifts}{' '}
                  {stats.shifts === 1 ? 'směna' : stats.shifts >= 2 && stats.shifts <= 4 ? 'směny' : 'směn'}
                </span>
                <span>{share} %</span>
              </div>
              <div className="mt-2 h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full ${color.swatch} transition-all`}
                  style={{ width: `${share}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
