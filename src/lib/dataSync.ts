import type {
  CachedDatasetBundle,
  DataManifest,
  Exercise,
  ExerciseDataset,
  Meal,
  NutritionDataset,
} from '../types';
import { loadCachedDataset, saveCachedDataset } from './storage';

const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function isValidUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  return value.startsWith('https://') || value.startsWith('http://');
}

export function validateExerciseItem(item: unknown): item is Exercise {
  if (!item || typeof item !== 'object') return false;
  const e = item as Record<string, unknown>;
  return (
    typeof e.id === 'string' &&
    typeof e.name === 'string' &&
    typeof e.scientific_note === 'string' &&
    e.scientific_note.length > 10 &&
    isValidUrl(e.source_url) &&
    typeof e.updated_at === 'string' &&
    YEAR_MONTH_RE.test(e.updated_at) &&
    Array.isArray(e.primary_muscles) &&
    Array.isArray(e.cues)
  );
}

export function validateMealItem(item: unknown): item is Meal {
  if (!item || typeof item !== 'object') return false;
  const m = item as Record<string, unknown>;
  return (
    typeof m.id === 'string' &&
    typeof m.name === 'string' &&
    typeof m.calories === 'number' &&
    typeof m.protein_g === 'number' &&
    typeof m.carbs_g === 'number' &&
    typeof m.fat_g === 'number' &&
    typeof m.scientific_note === 'string' &&
    m.scientific_note.length > 10 &&
    isValidUrl(m.source_url) &&
    typeof m.updated_at === 'string' &&
    YEAR_MONTH_RE.test(m.updated_at) &&
    Array.isArray(m.ingredients)
  );
}

function resolveRelativeUrl(manifestUrl: string, targetUrl: string): string {
  if (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')) {
    return targetUrl;
  }
  if (manifestUrl.startsWith('http://') || manifestUrl.startsWith('https://')) {
    return new URL(targetUrl, manifestUrl).toString();
  }
  return targetUrl;
}

export interface SyncResult {
  bundle: CachedDatasetBundle;
  status: 'updated' | 'up-to-date' | 'offline-fallback';
  message: string;
}

export async function fetchAndSyncDataset(
  manifestUrl = '/data/manifest-data.json',
  currentVersion?: string
): Promise<SyncResult> {
  try {
    const manifestRes = await fetch(manifestUrl, { cache: 'no-store' });
    if (!manifestRes.ok) {
      throw new Error(`Không tải được manifest (HTTP ${manifestRes.status})`);
    }
    const manifest = (await manifestRes.json()) as DataManifest;

    const exercisesUrl = resolveRelativeUrl(
      manifestUrl,
      manifest.exercises_url || '/data/exercises.json'
    );
    const nutritionUrl = resolveRelativeUrl(
      manifestUrl,
      manifest.nutrition_url || '/data/nutrition.json'
    );

    const [exRes, nutRes] = await Promise.all([
      fetch(exercisesUrl, { cache: 'no-store' }),
      fetch(nutritionUrl, { cache: 'no-store' }),
    ]);

    if (!exRes.ok || !nutRes.ok) {
      throw new Error('Không thể tải đủ tệp exercises.json hoặc nutrition.json');
    }

    const exData = (await exRes.json()) as ExerciseDataset;
    const nutData = (await nutRes.json()) as NutritionDataset;

    const validExercises = (exData.exercises || []).filter(validateExerciseItem);
    const validMeals = (nutData.meals || []).filter(validateMealItem);

    if (validExercises.length === 0 || validMeals.length === 0) {
      throw new Error('Dữ liệu từ Remote JSON không đạt chuẩn Schema khoa học.');
    }

    const bundle: CachedDatasetBundle = {
      version: manifest.version || exData.version || '2026-12',
      updated_at: manifest.updated_at || exData.updated_at || '2026-12',
      changelog: manifest.changelog || [],
      exercises: validExercises,
      meals: validMeals,
      lastSyncedAt: new Date().toISOString(),
      remoteManifestUrl: manifestUrl,
    };

    await saveCachedDataset(bundle);

    const isNewVersion = Boolean(currentVersion && currentVersion !== bundle.version);
    return {
      bundle,
      status: isNewVersion ? 'updated' : 'up-to-date',
      message: isNewVersion
        ? `Đã cập nhật thành công lên bản dữ liệu v${bundle.version} (${validExercises.length} bài tập, ${validMeals.length} món ăn).`
        : `Dữ liệu v${bundle.version} đã là phiên bản mới nhất (${validExercises.length} bài tập, ${validMeals.length} món ăn).`,
    };
  } catch (err) {
    const cached = await loadCachedDataset();
    if (cached) {
      return {
        bundle: cached,
        status: 'offline-fallback',
        message: `Đang dùng dữ liệu Offline v${cached.version} từ IndexedDB (${err instanceof Error ? err.message : 'mất kết nối'}).`,
      };
    }
    throw err;
  }
}

export async function bootstrapDataset(
  remoteManifestUrl = '/data/manifest-data.json'
): Promise<CachedDatasetBundle> {
  const cached = await loadCachedDataset();
  if (cached && cached.exercises.length >= 15 && cached.meals.length >= 10) {
    // Background refresh if online, without blocking initial offline render
    fetchAndSyncDataset(remoteManifestUrl, cached.version).catch(() => {});
    return cached;
  }

  const res = await fetchAndSyncDataset(remoteManifestUrl);
  return res.bundle;
}
