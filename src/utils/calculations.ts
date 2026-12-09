const CZ_MONTHS = [
  'Leden',
  'Únor',
  'Březen',
  'Duben',
  'Květen',
  'Červen',
  'Červenec',
  'Srpen',
  'Září',
  'Říjen',
  'Listopad',
  'Prosinec',
];

const CZ_MONTHS_GENITIVE = [
  'ledna',
  'února',
  'března',
  'dubna',
  'května',
  'června',
  'července',
  'srpna',
  'září',
  'října',
  'listopadu',
  'prosince',
];

const CZ_WEEKDAYS_SHORT = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];

export const CALENDAR_WEEKDAYS = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];

/**
 * Parses Czech or English decimal input (e.g. "6,5" or "6.5") into a finite number.
 */
export function parseDecimalInput(raw: string): number {
  const normalized = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!normalized) return Number.NaN;
  return Number(normalized);
}

/**
 * Calculates net worked hours from HH:MM start/end and break minutes.
 * Automatically handles overnight shifts (e.g. 22:00 -> 06:00).
 */
export function calculateRangeHours(
  startTime: string,
  endTime: string,
  breakMinutes: number
): { hours: number; grossMinutes: number; isOvernight: boolean } | null {
  if (!/^[0-2][0-9]:[0-5][0-9]$/.test(startTime) || !/^[0-2][0-9]:[0-5][0-9]$/.test(endTime)) {
    return null;
  }

  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  if (startH > 23 || endH > 23 || startM > 59 || endM > 59) {
    return null;
  }

  const startTotal = startH * 60 + startM;
  const endTotal = endH * 60 + endM;
  const isOvernight = endTotal <= startTotal;
  const grossMinutes = isOvernight ? 24 * 60 - startTotal + endTotal : endTotal - startTotal;
  const safeBreak = Number.isFinite(breakMinutes) && breakMinutes > 0 ? breakMinutes : 0;
  const netMinutes = grossMinutes - safeBreak;

  if (netMinutes <= 0) {
    return { hours: 0, grossMinutes, isOvernight };
  }

  const hours = Math.round((netMinutes / 60) * 100) / 100;
  return { hours, grossMinutes, isOvernight };
}

/**
 * Simple exact earnings calculation: hours * hourlyRate rounded to 2 decimal places.
 */
export function calculateEarnings(hours: number, hourlyRate: number): number {
  if (!Number.isFinite(hours) || !Number.isFinite(hourlyRate) || hours <= 0 || hourlyRate <= 0) {
    return 0;
  }
  return Math.round(hours * hourlyRate * 100) / 100;
}

export function formatCurrencyCZK(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const hasDecimals = Math.abs(safe - Math.round(safe)) > 0.001;
  return new Intl.NumberFormat('cs-CZ', {
    style: 'currency',
    currency: 'CZK',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(safe);
}

export function formatHours(hours: number): string {
  const safe = Number.isFinite(hours) ? hours : 0;
  const rounded = Math.round(safe * 100) / 100;
  return `${new Intl.NumberFormat('cs-CZ', {
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 2,
  }).format(rounded)} h`;
}

export function formatMonthTitle(year: number, monthIndex: number): string {
  return `${CZ_MONTHS[monthIndex] ?? ''} ${year}`;
}

export function formatDateShortCZ(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateStr;
  const [y, m, d] = parts;
  const dt = new Date(y, m - 1, d);
  const weekday = CZ_WEEKDAYS_SHORT[dt.getDay()] ?? '';
  return `${weekday} ${d}. ${m}.`;
}

export function formatDateFullCZ(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateStr;
  const [y, m, d] = parts;
  return `${d}. ${CZ_MONTHS_GENITIVE[m - 1] ?? m + '.'} ${y}`;
}

export function toISODate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function getTodayISO(): string {
  const now = new Date();
  return toISODate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function getMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export interface CalendarCell {
  date: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

/**
 * Generates a Monday-first 35- or 42-cell grid for the selected month.
 */
export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();

  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const todayISO = getTodayISO();

  const cells: CalendarCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    if (i < startOffset) {
      const dayNum = prevMonthDays - startOffset + i + 1;
      const prevDate = new Date(year, monthIndex - 1, dayNum);
      const iso = toISODate(prevDate.getFullYear(), prevDate.getMonth(), dayNum);
      cells.push({
        date: iso,
        dayNumber: dayNum,
        inCurrentMonth: false,
        isToday: iso === todayISO,
      });
    } else if (i < startOffset + daysInMonth) {
      const dayNum = i - startOffset + 1;
      const iso = toISODate(year, monthIndex, dayNum);
      cells.push({
        date: iso,
        dayNumber: dayNum,
        inCurrentMonth: true,
        isToday: iso === todayISO,
      });
    } else {
      const dayNum = i - (startOffset + daysInMonth) + 1;
      const nextDate = new Date(year, monthIndex + 1, dayNum);
      const iso = toISODate(nextDate.getFullYear(), nextDate.getMonth(), dayNum);
      cells.push({
        date: iso,
        dayNumber: dayNum,
        inCurrentMonth: false,
        isToday: iso === todayISO,
      });
    }
  }

  return cells;
}
