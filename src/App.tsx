import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Columns2,
  List,
  LogOut,
  Menu,
  Plus,
} from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType, signOutUser } from './firebase';
import {
  createJob,
  createShift,
  deleteJobWithShifts,
  deleteShift,
  toggleArchiveJob,
  updateJob,
  updateShift,
} from './services/firestoreService';
import { Job, JobInput, Shift, ShiftInput } from './types';
import {
  formatCurrencyCZK,
  formatHours,
  formatMonthTitle,
  getMonthKey,
  getTodayISO,
} from './utils/calculations';
import { ErrorBoundary } from './components/ErrorBoundary';
import { JobBreakdown } from './components/JobBreakdown';
import { JobModal } from './components/JobModal';
import { LoginView } from './components/LoginView';
import { MonthCalendar } from './components/MonthCalendar';
import { ShiftModal } from './components/ShiftModal';
import { ShiftTable } from './components/ShiftTable';
import { Sidebar } from './components/Sidebar';

type ViewMode = 'both' | 'calendar' | 'list';

function DashboardApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState(now.getMonth());
  const [selectedJobId, setSelectedJobId] = useState<string | 'all'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('both');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);

  const [shiftModalOpen, setShiftModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [shiftDefaultDate, setShiftDefaultDate] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setJobs([]);
        setShifts([]);
        setLoadingData(false);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady || !uid) return;

    setLoadingData(true);
    let jobsLoaded = false;
    let shiftsLoaded = false;

    const markLoaded = () => {
      if (jobsLoaded && shiftsLoaded) {
        setLoadingData(false);
      }
    };

    const jobsQuery = query(
      collection(db, 'jobs'),
      where('ownerId', '==', uid),
      limit(100)
    );

    const shiftsQuery = query(
      collection(db, 'shifts'),
      where('ownerId', '==', uid),
      limit(500)
    );

    const unsubJobs = onSnapshot(
      jobsQuery,
      (snapshot) => {
        const loaded: Job[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Job, 'id'>),
        }));
        loaded.sort((a, b) => a.name.localeCompare(b.name, 'cs'));
        setJobs(loaded);
        jobsLoaded = true;
        markLoaded();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'jobs');
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    );

    const unsubShifts = onSnapshot(
      shiftsQuery,
      (snapshot) => {
        const loaded: Shift[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Shift, 'id'>),
        }));
        setShifts(loaded);
        shiftsLoaded = true;
        markLoaded();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'shifts');
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      }
    );

    return () => {
      unsubJobs();
      unsubShifts();
    };
  }, [authReady, uid]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const jobsById = useMemo(() => {
    const map = new Map<string, Job>();
    for (const j of jobs) map.set(j.id, j);
    return map;
  }, [jobs]);

  const activeJobs = useMemo(() => jobs.filter((j) => !j.archived), [jobs]);
  const currentMonthKey = getMonthKey(year, monthIndex);

  const monthShifts = useMemo(() => {
    return shifts.filter((s) => s.date.startsWith(currentMonthKey));
  }, [shifts, currentMonthKey]);

  const visibleShifts = useMemo(() => {
    if (selectedJobId === 'all') return monthShifts;
    return monthShifts.filter((s) => s.jobId === selectedJobId);
  }, [monthShifts, selectedJobId]);

  const kpi = useMemo(() => {
    const totalEarnings = visibleShifts.reduce((acc, s) => acc + s.earnings, 0);
    const totalHours = visibleShifts.reduce((acc, s) => acc + s.hours, 0);
    const shiftCount = visibleShifts.length;
    const avgRate = totalHours > 0 ? Math.round((totalEarnings / totalHours) * 100) / 100 : 0;
    return { totalEarnings, totalHours, shiftCount, avgRate };
  }, [visibleShifts]);

  const selectedJob = selectedJobId === 'all' ? null : jobsById.get(selectedJobId) ?? null;

  const showToast = (msg: string) => setToast(msg);

  const handlePrevMonth = () => {
    if (monthIndex === 0) {
      setYear((y) => y - 1);
      setMonthIndex(11);
    } else {
      setMonthIndex((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (monthIndex === 11) {
      setYear((y) => y + 1);
      setMonthIndex(0);
    } else {
      setMonthIndex((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const today = new Date();
    setYear(today.getFullYear());
    setMonthIndex(today.getMonth());
  };

  const openNewJobModal = () => {
    setEditingJob(null);
    setJobModalOpen(true);
  };

  const openEditJobModal = (job: Job) => {
    setEditingJob(job);
    setJobModalOpen(true);
  };

  const openNewShiftModal = (date?: string) => {
    if (activeJobs.length === 0) {
      openNewJobModal();
      return;
    }
    setEditingShift(null);
    setShiftDefaultDate(date ?? getTodayISO());
    setShiftModalOpen(true);
  };

  const openEditShiftModal = (shift: Shift) => {
    setEditingShift(shift);
    setShiftDefaultDate(shift.date);
    setShiftModalOpen(true);
  };

  const handleSaveJob = async (input: JobInput, existingId?: string) => {
    if (existingId) {
      await updateJob(existingId, input);
      showToast('Brigáda byla upravena.');
    } else {
      await createJob(input);
      showToast('Nová brigáda byla přidána.');
    }
  };

  const handleToggleArchiveJob = async (job: Job) => {
    await toggleArchiveJob(job.id, !job.archived);
    if (!job.archived && selectedJobId === job.id) {
      setSelectedJobId('all');
    }
    showToast(job.archived ? 'Brigáda byla obnovena z archivu.' : 'Brigáda byla archivována.');
  };

  const handleDeleteJob = async (job: Job) => {
    const related = shifts.filter((s) => s.jobId === job.id);
    await deleteJobWithShifts(job.id, related);
    if (selectedJobId === job.id) {
      setSelectedJobId('all');
    }
    showToast('Brigáda byla smazána.');
  };

  const handleSaveShift = async (input: ShiftInput, existingId?: string) => {
    if (existingId) {
      await updateShift(existingId, input);
      showToast('Směna byla upravena.');
    } else {
      await createShift(input);
      showToast('Směna byla uložena.');
    }
  };

  const handleDeleteShift = async (shiftId: string) => {
    await deleteShift(shiftId);
    showToast('Směna byla smazána.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-slate-300 border-t-emerald-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const editingJobShiftCount = editingJob
    ? shifts.filter((s) => s.jobId === editingJob.id).length
    : 0;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        jobs={jobs}
        monthShifts={monthShifts}
        selectedJobId={selectedJobId}
        onSelectJob={setSelectedJobId}
        onAddJob={openNewJobModal}
        onEditJob={openEditJobModal}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer"
              aria-label="Otevřít seznam brigád"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">Přehled</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {selectedJob ? selectedJob.name : 'Všechny brigády'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openNewShiftModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Zapsat směnu
            </button>

            <div className="h-5 w-px bg-slate-200 hidden sm:block" aria-hidden="true" />

            <div className="flex items-center gap-2">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? 'Uživatel'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center">
                  {(user.displayName ?? user.email ?? 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                title="Odhlásit se"
                aria-label="Odhlásit se"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Month navigation & view switcher toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-l-lg transition-colors cursor-pointer"
                  aria-label="Předchozí měsíc"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-3.5 text-sm font-semibold text-slate-900 min-w-36 text-center whitespace-nowrap">
                  {formatMonthTitle(year, monthIndex)}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-r-lg transition-colors cursor-pointer"
                  aria-label="Následující měsíc"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleJumpToday}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Tento měsíc
              </button>
            </div>

            <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setViewMode('both')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'both'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Oba pohledy
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'calendar'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Kalendář
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                Seznam
              </button>
            </div>
          </div>

          {loadingData ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-24 bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
                  >
                    <div className="h-3 w-24 bg-slate-200 rounded mb-3" />
                    <div className="h-6 w-32 bg-slate-200 rounded" />
                  </div>
                ))}
              </div>
              <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : jobs.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center max-w-xl mx-auto">
              <h2 className="text-lg font-bold text-slate-900 mb-2">
                Začni přidáním své první brigády
              </h2>
              <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                Zadej název brigády a výchozí hodinovou sazbu. Potom už můžeš jedním kliknutím do
                kalendáře zapisovat odpracované hodiny ke každému dni.
              </p>
              <button
                type="button"
                onClick={openNewJobModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Přidat první brigádu
              </button>
            </div>
          ) : (
            <>
              {/* KPI summary strip */}
              <section
                aria-label="Měsíční souhrn"
                className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 divide-x-0 sm:divide-x divide-slate-200 overflow-hidden"
              >
                <div className="p-4 sm:p-5">
                  <div className="text-xs font-medium text-slate-500 mb-1.5">Celkový výdělek</div>
                  <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-emerald-700">
                    {formatCurrencyCZK(kpi.totalEarnings)}
                  </div>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="text-xs font-medium text-slate-500 mb-1.5">Odpracováno hodin</div>
                  <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-slate-900">
                    {formatHours(kpi.totalHours)}
                  </div>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="text-xs font-medium text-slate-500 mb-1.5">Počet směn</div>
                  <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-slate-900">
                    {kpi.shiftCount}
                  </div>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="text-xs font-medium text-slate-500 mb-1.5">Průměrná sazba</div>
                  <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-slate-900">
                    {kpi.avgRate > 0 ? `${formatCurrencyCZK(kpi.avgRate)}/h` : '—'}
                  </div>
                </div>
              </section>

              {/* Earnings per job breakdown */}
              <JobBreakdown
                jobs={jobs}
                monthShifts={monthShifts}
                selectedJobId={selectedJobId}
                onSelectJob={setSelectedJobId}
              />

              {/* Calendar view */}
              {(viewMode === 'both' || viewMode === 'calendar') && (
                <section aria-label="Měsíční kalendář směn">
                  <MonthCalendar
                    year={year}
                    monthIndex={monthIndex}
                    shifts={visibleShifts}
                    jobsById={jobsById}
                    canAddShift={activeJobs.length > 0}
                    onAddShiftForDate={(date) => openNewShiftModal(date)}
                    onEditShift={openEditShiftModal}
                  />
                </section>
              )}

              {/* Tabular list view */}
              {(viewMode === 'both' || viewMode === 'list') && (
                <section aria-label="Tabulka směn">
                  <ShiftTable
                    shifts={visibleShifts}
                    jobsById={jobsById}
                    canAddShift={activeJobs.length > 0}
                    onAddShift={() => openNewShiftModal()}
                    onEditShift={openEditShiftModal}
                    onDeleteShift={handleDeleteShift}
                  />
                </section>
              )}
            </>
          )}
        </main>
      </div>

      <JobModal
        open={jobModalOpen}
        editingJob={editingJob}
        relatedShiftCount={editingJobShiftCount}
        onClose={() => setJobModalOpen(false)}
        onSave={handleSaveJob}
        onToggleArchive={handleToggleArchiveJob}
        onDelete={handleDeleteJob}
      />

      <ShiftModal
        open={shiftModalOpen}
        jobs={jobs}
        editingShift={editingShift}
        defaultDate={shiftDefaultDate}
        defaultJobId={selectedJobId === 'all' ? null : selectedJobId}
        onClose={() => setShiftModalOpen(false)}
        onSave={handleSaveShift}
        onDelete={handleDeleteShift}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DashboardApp />
    </ErrorBoundary>
  );
}
