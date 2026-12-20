import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const VALID_CATEGORIES = new Set(['push', 'pull', 'legs', 'core']);
const VALID_DIFFICULTIES = new Set(['beginner', 'intermediate', 'advanced']);
const VALID_MEAL_TYPES = new Set(['breakfast', 'lunch', 'dinner', 'snack']);

function isHttpsUrl(value) {
  return typeof value === 'string' && /^https?:\/\/.+/.test(value);
}

export function validateExercise(ex, index = 0) {
  const errors = [];
  const prefix = `exercises[${index}] (${ex?.id ?? 'unknown'})`;

  if (!ex || typeof ex !== 'object') {
    return [`${prefix}: phải là object`];
  }
  if (typeof ex.id !== 'string' || ex.id.trim().length < 2) {
    errors.push(`${prefix}: thiếu id hợp lệ`);
  }
  if (typeof ex.name !== 'string' || ex.name.trim().length < 2) {
    errors.push(`${prefix}: thiếu name`);
  }
  if (!VALID_CATEGORIES.has(ex.category)) {
    errors.push(`${prefix}: category không hợp lệ (${ex.category})`);
  }
  if (!VALID_DIFFICULTIES.has(ex.difficulty)) {
    errors.push(`${prefix}: difficulty không hợp lệ (${ex.difficulty})`);
  }
  if (!Array.isArray(ex.primary_muscles) || ex.primary_muscles.length === 0) {
    errors.push(`${prefix}: cần ít nhất 1 primary_muscles`);
  }
  if (!Array.isArray(ex.cues) || ex.cues.length === 0) {
    errors.push(`${prefix}: cần ít nhất 1 cue kỹ thuật`);
  }
  if (!Array.isArray(ex.common_mistakes) || ex.common_mistakes.length === 0) {
    errors.push(`${prefix}: cần ít nhất 1 common_mistakes`);
  }
  if (typeof ex.scientific_note !== 'string' || ex.scientific_note.trim().length < 20) {
    errors.push(`${prefix}: thiếu scientific_note đủ chi tiết`);
  }
  if (!isHttpsUrl(ex.source_url)) {
    errors.push(`${prefix}: source_url phải là URL http(s) hợp lệ`);
  }
  if (typeof ex.updated_at !== 'string' || !YEAR_MONTH_RE.test(ex.updated_at)) {
    errors.push(`${prefix}: updated_at phải đúng định dạng YYYY-MM`);
  }
  return errors;
}

export function validateMeal(meal, index = 0) {
  const errors = [];
  const prefix = `meals[${index}] (${meal?.id ?? 'unknown'})`;

  if (!meal || typeof meal !== 'object') {
    return [`${prefix}: phải là object`];
  }
  if (typeof meal.id !== 'string' || meal.id.trim().length < 2) {
    errors.push(`${prefix}: thiếu id hợp lệ`);
  }
  if (typeof meal.name !== 'string' || meal.name.trim().length < 2) {
    errors.push(`${prefix}: thiếu name`);
  }
  if (!VALID_MEAL_TYPES.has(meal.meal_type)) {
    errors.push(`${prefix}: meal_type không hợp lệ (${meal.meal_type})`);
  }
  for (const field of ['calories', 'protein_g', 'carbs_g', 'fat_g']) {
    if (typeof meal[field] !== 'number' || Number.isNaN(meal[field]) || meal[field] < 0) {
      errors.push(`${prefix}: trường số ${field} không hợp lệ`);
    }
  }
  if (!Array.isArray(meal.ingredients) || meal.ingredients.length === 0) {
    errors.push(`${prefix}: cần danh sách ingredients`);
  }
  if (!Array.isArray(meal.steps) || meal.steps.length === 0) {
    errors.push(`${prefix}: cần danh sách steps`);
  }
  if (typeof meal.scientific_note !== 'string' || meal.scientific_note.trim().length < 20) {
    errors.push(`${prefix}: thiếu scientific_note đủ chi tiết`);
  }
  if (!isHttpsUrl(meal.source_url)) {
    errors.push(`${prefix}: source_url phải là URL http(s) hợp lệ`);
  }
  if (typeof meal.updated_at !== 'string' || !YEAR_MONTH_RE.test(meal.updated_at)) {
    errors.push(`${prefix}: updated_at phải đúng định dạng YYYY-MM`);
  }
  return errors;
}

export function validateDatasetsOnDisk(rootDir) {
  const dataDir = path.join(rootDir, 'public', 'data');
  const exPath = path.join(dataDir, 'exercises.json');
  const nutPath = path.join(dataDir, 'nutrition.json');
  const manifestPath = path.join(dataDir, 'manifest-data.json');

  const exJson = JSON.parse(fs.readFileSync(exPath, 'utf8'));
  const nutJson = JSON.parse(fs.readFileSync(nutPath, 'utf8'));
  const manifestJson = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const errors = [];

  if (!YEAR_MONTH_RE.test(exJson.version || '')) {
    errors.push(`exercises.json: version không đúng YYYY-MM (${exJson.version})`);
  }
  if (!YEAR_MONTH_RE.test(nutJson.version || '')) {
    errors.push(`nutrition.json: version không đúng YYYY-MM (${nutJson.version})`);
  }
  if (!YEAR_MONTH_RE.test(manifestJson.version || '')) {
    errors.push(`manifest-data.json: version không đúng YYYY-MM (${manifestJson.version})`);
  }

  const seenExIds = new Set();
  (exJson.exercises || []).forEach((ex, i) => {
    errors.push(...validateExercise(ex, i));
    if (seenExIds.has(ex.id)) errors.push(`exercises.json: trùng id "${ex.id}"`);
    seenExIds.add(ex.id);
  });

  const seenMealIds = new Set();
  (nutJson.meals || []).forEach((meal, i) => {
    errors.push(...validateMeal(meal, i));
    if (seenMealIds.has(meal.id)) errors.push(`nutrition.json: trùng id "${meal.id}"`);
    seenMealIds.add(meal.id);
  });

  return {
    valid: errors.length === 0,
    errors,
    exerciseCount: (exJson.exercises || []).length,
    mealCount: (nutJson.meals || []).length,
    version: manifestJson.version,
  };
}

// CLI execution
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const result = validateDatasetsOnDisk(rootDir);
  if (!result.valid) {
    console.error('❌ Schema validation failed:');
    for (const err of result.errors) console.error('  -', err);
    process.exit(1);
  }
  console.log(
    `✅ Schema hợp lệ! Version v${result.version} — ${result.exerciseCount} bài tập, ${result.mealCount} món ăn Việt Nam.`
  );
}
