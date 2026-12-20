import type { AppPersistedState, CachedDatasetBundle } from '../types';
import { getTodayISO } from './science';

const DB_NAME = 'fitscience_vn_offline_db';
const DB_VERSION = 1;
const STORE_KV = 'kv_store';

const STATE_KEY = 'app_state_v1';
const DATASET_KEY = 'cached_dataset_v1';

export const DEFAULT_APP_STATE: AppPersistedState = {
  profile: {
    name: 'Minh Quân',
    gender: 'male',
    age: 26,
    height_cm: 173,
    weight_kg: 71.5,
    activity: 'moderate',
    goal: 'cut',
  },
  programConfig: {
    level: 'intermediate',
    daysPerWeek: 4,
    split: 'ppl-upper',
  },
  workoutLogs: [
    {
      id: 'seed-log-1',
      date: '2026-12-10',
      completedAt: '2026-12-10T18:30:00.000Z',
      dayPlanId: 'pplu-push',
      dayTitle: 'Buổi 1: Push (Đẩy)',
      durationSec: 3120,
      totalVolumeKg: 6420,
      totalSets: 18,
      exercises: [
        {
          exerciseId: 'barbell-bench-press',
          exerciseName: 'Đẩy ngực ngang với thanh đòn',
          sets: [
            { setNumber: 1, weightKg: 65, reps: 8, completed: true },
            { setNumber: 2, weightKg: 67.5, reps: 7, completed: true },
            { setNumber: 3, weightKg: 67.5, reps: 7, completed: true },
            { setNumber: 4, weightKg: 65, reps: 8, completed: true },
          ],
          topEst1RM: 83.3,
          totalVolume: 1985,
        },
        {
          exerciseId: 'incline-dumbbell-press',
          exerciseName: 'Đẩy ngực trên với tạ đơn',
          sets: [
            { setNumber: 1, weightKg: 22, reps: 10, completed: true },
            { setNumber: 2, weightKg: 22, reps: 10, completed: true },
            { setNumber: 3, weightKg: 22, reps: 9, completed: true },
          ],
          topEst1RM: 29.3,
          totalVolume: 638,
        },
      ],
    },
    {
      id: 'seed-log-2',
      date: '2026-12-13',
      completedAt: '2026-12-13T18:20:00.000Z',
      dayPlanId: 'pplu-legs',
      dayTitle: 'Buổi 3: Legs (Chân)',
      durationSec: 3480,
      totalVolumeKg: 8150,
      totalSets: 19,
      exercises: [
        {
          exerciseId: 'barbell-back-squat',
          exerciseName: 'Squat với thanh đòn sau vai',
          sets: [
            { setNumber: 1, weightKg: 90, reps: 8, completed: true },
            { setNumber: 2, weightKg: 95, reps: 7, completed: true },
            { setNumber: 3, weightKg: 95, reps: 7, completed: true },
            { setNumber: 4, weightKg: 95, reps: 6, completed: true },
          ],
          topEst1RM: 117.2,
          totalVolume: 2620,
        },
        {
          exerciseId: 'romanian-deadlift',
          exerciseName: 'Romanian Deadlift (RDL) với thanh đòn/tạ đơn',
          sets: [
            { setNumber: 1, weightKg: 80, reps: 10, completed: true },
            { setNumber: 2, weightKg: 85, reps: 9, completed: true },
            { setNumber: 3, weightKg: 85, reps: 8, completed: true },
          ],
          topEst1RM: 110.5,
          totalVolume: 2245,
        },
      ],
    },
    {
      id: 'seed-log-3',
      date: '2026-12-16',
      completedAt: '2026-12-16T18:45:00.000Z',
      dayPlanId: 'pplu-push',
      dayTitle: 'Buổi 1: Push (Đẩy)',
      durationSec: 3240,
      totalVolumeKg: 6890,
      totalSets: 19,
      exercises: [
        {
          exerciseId: 'barbell-bench-press',
          exerciseName: 'Đẩy ngực ngang với thanh đòn',
          sets: [
            { setNumber: 1, weightKg: 67.5, reps: 8, completed: true },
            { setNumber: 2, weightKg: 70, reps: 7, completed: true },
            { setNumber: 3, weightKg: 70, reps: 7, completed: true },
            { setNumber: 4, weightKg: 67.5, reps: 8, completed: true },
          ],
          topEst1RM: 86.3,
          totalVolume: 2060,
        },
      ],
    },
    {
      id: 'seed-log-4',
      date: '2026-12-18',
      completedAt: '2026-12-18T18:10:00.000Z',
      dayPlanId: 'pplu-legs',
      dayTitle: 'Buổi 3: Legs (Chân)',
      durationSec: 3540,
      totalVolumeKg: 8520,
      totalSets: 19,
      exercises: [
        {
          exerciseId: 'barbell-back-squat',
          exerciseName: 'Squat với thanh đòn sau vai',
          sets: [
            { setNumber: 1, weightKg: 95, reps: 8, completed: true },
            { setNumber: 2, weightKg: 97.5, reps: 7, completed: true },
            { setNumber: 3, weightKg: 97.5, reps: 7, completed: true },
            { setNumber: 4, weightKg: 97.5, reps: 7, completed: true },
          ],
          topEst1RM: 120.3,
          totalVolume: 2807.5,
        },
      ],
    },
  ],
  weightHistory: [
    { date: '2026-11-15', weightKg: 74.2 },
    { date: '2026-11-22', weightKg: 73.6 },
    { date: '2026-11-29', weightKg: 73.1 },
    { date: '2026-12-06', weightKg: 72.5 },
    { date: '2026-12-13', weightKg: 72.0 },
    { date: '2026-12-20', weightKg: 71.5 },
  ],
  dailyMealPlan: {
    date: getTodayISO(),
    selectedMealIds: {
      breakfast: 'breakfast-oats-whey-banana',
      lunch: 'lunch-chicken-brown-rice-broccoli',
      dinner: 'dinner-salmon-sweet-potato',
      snack: 'snack-greek-yogurt-chia',
    },
    consumedSlots: ['breakfast', 'lunch'],
  },
  activeDayIndex: 0,
  streakDays: 6,
  lastWorkoutDate: '2026-12-18',
  remoteManifestUrl: '/data/manifest-data.json',
};

function openDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_KV)) {
          db.createObjectStore(STORE_KV);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDB();
  if (db) {
    const val = await new Promise<T | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_KV, 'readonly');
        const store = tx.objectStore(STORE_KV);
        const req = store.get(key);
        req.onsuccess = () => resolve((req.result as T) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (val !== null) return val;
  }

  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }

  const db = await openDB();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadAppState(): Promise<AppPersistedState> {
  const saved = await idbGet<AppPersistedState>(STATE_KEY);
  if (!saved) return DEFAULT_APP_STATE;

  const today = getTodayISO();
  const dailyMealPlan =
    saved.dailyMealPlan?.date === today
      ? saved.dailyMealPlan
      : {
          date: today,
          selectedMealIds:
            saved.dailyMealPlan?.selectedMealIds ??
            DEFAULT_APP_STATE.dailyMealPlan.selectedMealIds,
          consumedSlots: [],
        };

  return {
    ...DEFAULT_APP_STATE,
    ...saved,
    profile: { ...DEFAULT_APP_STATE.profile, ...saved.profile },
    programConfig: { ...DEFAULT_APP_STATE.programConfig, ...saved.programConfig },
    dailyMealPlan,
  };
}

export async function saveAppState(state: AppPersistedState): Promise<void> {
  await idbSet(STATE_KEY, state);
}

export async function loadCachedDataset(): Promise<CachedDatasetBundle | null> {
  return idbGet<CachedDatasetBundle>(DATASET_KEY);
}

export async function saveCachedDataset(bundle: CachedDatasetBundle): Promise<void> {
  await idbSet(DATASET_KEY, bundle);
}

export async function resetAllLocalData(): Promise<AppPersistedState> {
  await idbSet(STATE_KEY, DEFAULT_APP_STATE);
  return DEFAULT_APP_STATE;
}
