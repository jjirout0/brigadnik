import {
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { JobInput, Shift, ShiftInput, VALIDATION_LIMITS } from '../types';
import { calculateEarnings } from '../utils/calculations';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Pro uložení změn musíš být přihlášený.');
  }
  return uid;
}

function sanitizeJobPayload(input: JobInput) {
  const name = input.name.trim().slice(0, VALIDATION_LIMITS.JOB_NAME_MAX);
  const hourlyRate = Math.round(Number(input.hourlyRate) * 100) / 100;

  if (name.length < VALIDATION_LIMITS.JOB_NAME_MIN) {
    throw new Error('Zadej název brigády.');
  }
  if (
    !Number.isFinite(hourlyRate) ||
    hourlyRate < VALIDATION_LIMITS.HOURLY_RATE_MIN ||
    hourlyRate > VALIDATION_LIMITS.HOURLY_RATE_MAX
  ) {
    throw new Error('Hodinová sazba musí být kladné číslo v rozmezí 1 až 100 000 Kč.');
  }

  return {
    name,
    hourlyRate,
    color: input.color,
    archived: Boolean(input.archived ?? false),
  };
}

function sanitizeShiftPayload(input: ShiftInput) {
  const jobId = input.jobId.trim();
  const date = input.date.trim();
  const entryMode = input.entryMode;
  const startTime = entryMode === 'range' ? input.startTime.trim().slice(0, 5) : '';
  const endTime = entryMode === 'range' ? input.endTime.trim().slice(0, 5) : '';
  const breakMinutes =
    entryMode === 'range' ? Math.max(0, Math.min(VALIDATION_LIMITS.BREAK_MINUTES_MAX, Math.round(input.breakMinutes))) : 0;
  const hours = Math.round(Number(input.hours) * 100) / 100;
  const hourlyRate = Math.round(Number(input.hourlyRate) * 100) / 100;
  const note = input.note.trim().slice(0, VALIDATION_LIMITS.SHIFT_NOTE_MAX);

  if (!VALIDATION_LIMITS.ID_PATTERN.test(jobId)) {
    throw new Error('Vyber platnou brigádu.');
  }
  if (!VALIDATION_LIMITS.DATE_PATTERN.test(date)) {
    throw new Error('Vyber platné datum směny.');
  }
  if (!VALIDATION_LIMITS.TIME_PATTERN.test(startTime) || !VALIDATION_LIMITS.TIME_PATTERN.test(endTime)) {
    throw new Error('Čas začátku nebo konce směny není ve správném formátu HH:MM.');
  }
  if (!Number.isFinite(hours) || hours < VALIDATION_LIMITS.SHIFT_HOURS_MIN || hours > VALIDATION_LIMITS.SHIFT_HOURS_MAX) {
    throw new Error('Odpracované hodiny musí být v rozmezí 0,01 až 24 hodin.');
  }
  if (
    !Number.isFinite(hourlyRate) ||
    hourlyRate < VALIDATION_LIMITS.HOURLY_RATE_MIN ||
    hourlyRate > VALIDATION_LIMITS.HOURLY_RATE_MAX
  ) {
    throw new Error('Hodinová sazba musí být kladné číslo v rozmezí 1 až 100 000 Kč.');
  }

  const earnings = calculateEarnings(hours, hourlyRate);

  return {
    jobId,
    date,
    entryMode,
    startTime,
    endTime,
    breakMinutes,
    hours,
    hourlyRate,
    earnings,
    note,
  };
}

export async function createJob(input: JobInput): Promise<string> {
  const uid = requireUid();
  const payload = sanitizeJobPayload(input);
  const ref = doc(collection(db, 'jobs'));
  const path = `jobs/${ref.id}`;

  try {
    await setDoc(ref, {
      ownerId: uid,
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJob(jobId: string, input: JobInput): Promise<void> {
  requireUid();
  const payload = sanitizeJobPayload(input);
  const path = `jobs/${jobId}`;

  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleArchiveJob(jobId: string, archived: boolean): Promise<void> {
  requireUid();
  const path = `jobs/${jobId}`;
  try {
    await updateDoc(doc(db, 'jobs', jobId), {
      archived,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteJobWithShifts(jobId: string, relatedShifts: Shift[]): Promise<void> {
  requireUid();
  const path = `jobs/${jobId}`;
  try {
    const batch = writeBatch(db);
    for (const shift of relatedShifts) {
      batch.delete(doc(db, 'shifts', shift.id));
    }
    batch.delete(doc(db, 'jobs', jobId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createShift(input: ShiftInput): Promise<string> {
  const uid = requireUid();
  const payload = sanitizeShiftPayload(input);
  const ref = doc(collection(db, 'shifts'));
  const path = `shifts/${ref.id}`;

  try {
    await setDoc(ref, {
      ownerId: uid,
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateShift(shiftId: string, input: ShiftInput): Promise<void> {
  requireUid();
  const payload = sanitizeShiftPayload(input);
  const path = `shifts/${shiftId}`;

  try {
    await updateDoc(doc(db, 'shifts', shiftId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteShift(shiftId: string): Promise<void> {
  requireUid();
  const path = `shifts/${shiftId}`;

  try {
    await deleteDoc(doc(db, 'shifts', shiftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
