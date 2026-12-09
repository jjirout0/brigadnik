import { Timestamp } from 'firebase/firestore';

export type JobColorKey =
  | 'emerald'
  | 'blue'
  | 'amber'
  | 'rose'
  | 'violet'
  | 'teal'
  | 'slate'
  | 'orange';

export type EntryMode = 'hours' | 'range';

export interface Job {
  id: string;
  ownerId: string;
  name: string;
  hourlyRate: number;
  color: JobColorKey;
  archived: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Shift {
  id: string;
  ownerId: string;
  jobId: string;
  date: string; // YYYY-MM-DD
  entryMode: EntryMode;
  startTime: string; // HH:MM or ''
  endTime: string; // HH:MM or ''
  breakMinutes: number;
  hours: number;
  hourlyRate: number;
  earnings: number;
  note: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface JobInput {
  name: string;
  hourlyRate: number;
  color: JobColorKey;
  archived?: boolean;
}

export interface ShiftInput {
  jobId: string;
  date: string;
  entryMode: EntryMode;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  hours: number;
  hourlyRate: number;
  note: string;
}

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const VALIDATION_LIMITS = {
  JOB_NAME_MIN: 1,
  JOB_NAME_MAX: 80,
  HOURLY_RATE_MIN: 1,
  HOURLY_RATE_MAX: 100000,
  SHIFT_NOTE_MAX: 200,
  SHIFT_HOURS_MIN: 0.01,
  SHIFT_HOURS_MAX: 24,
  BREAK_MINUTES_MIN: 0,
  BREAK_MINUTES_MAX: 720,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  TIME_PATTERN: /^(|[0-2][0-9]:[0-5][0-9])$/,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
} as const;

export interface JobColorStyle {
  key: JobColorKey;
  label: string;
  swatch: string;
  softBg: string;
  softText: string;
  ring: string;
}

export const JOB_COLORS: JobColorStyle[] = [
  {
    key: 'emerald',
    label: 'Smaragdová',
    swatch: 'bg-emerald-600',
    softBg: 'bg-emerald-50',
    softText: 'text-emerald-800',
    ring: 'ring-emerald-600',
  },
  {
    key: 'blue',
    label: 'Modrá',
    swatch: 'bg-blue-600',
    softBg: 'bg-blue-50',
    softText: 'text-blue-800',
    ring: 'ring-blue-600',
  },
  {
    key: 'amber',
    label: 'Jantarová',
    swatch: 'bg-amber-500',
    softBg: 'bg-amber-50',
    softText: 'text-amber-800',
    ring: 'ring-amber-500',
  },
  {
    key: 'rose',
    label: 'Malinová',
    swatch: 'bg-rose-600',
    softBg: 'bg-rose-50',
    softText: 'text-rose-800',
    ring: 'ring-rose-600',
  },
  {
    key: 'violet',
    label: 'Fialová',
    swatch: 'bg-violet-600',
    softBg: 'bg-violet-50',
    softText: 'text-violet-800',
    ring: 'ring-violet-600',
  },
  {
    key: 'teal',
    label: 'Tyrkysová',
    swatch: 'bg-teal-600',
    softBg: 'bg-teal-50',
    softText: 'text-teal-800',
    ring: 'ring-teal-600',
  },
  {
    key: 'orange',
    label: 'Oranžová',
    swatch: 'bg-orange-500',
    softBg: 'bg-orange-50',
    softText: 'text-orange-800',
    ring: 'ring-orange-500',
  },
  {
    key: 'slate',
    label: 'Břidlicová',
    swatch: 'bg-slate-600',
    softBg: 'bg-slate-100',
    softText: 'text-slate-800',
    ring: 'ring-slate-600',
  },
];

export function getJobColorStyle(color?: JobColorKey): JobColorStyle {
  return JOB_COLORS.find((item) => item.key === color) ?? JOB_COLORS[0];
}
