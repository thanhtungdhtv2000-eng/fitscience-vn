export type TabId = 'dashboard' | 'workout' | 'nutrition' | 'profile';

export type MuscleCategory = 'push' | 'pull' | 'legs' | 'core';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type SplitType = 'ppl' | 'upper-lower' | 'ppl-upper';
export type DaysPerWeek = 3 | 4;
export type Gender = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type NutritionGoal = 'cut' | 'mini_cut' | 'maintain' | 'lean_bulk';

export interface Exercise {
  id: string;
  name: string;
  name_en: string;
  category: MuscleCategory;
  primary_muscles: string[];
  secondary_muscles: string[];
  equipment: string;
  difficulty: DifficultyLevel;
  default_sets: number;
  rep_range: string;
  rest_seconds: number;
  cues: string[];
  common_mistakes: string[];
  scientific_note: string;
  source_url: string;
  updated_at: string;
}

export interface Meal {
  id: string;
  name: string;
  meal_type: MealType;
  prep_time_min: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  ingredients: string[];
  steps: string[];
  scientific_note: string;
  source_label: string;
  source_url: string;
  updated_at: string;
}

export interface ChangelogEntry {
  version: string;
  date: string;
  summary: string;
  items: string[];
}

export interface DataManifest {
  app: string;
  version: string;
  updated_at: string;
  exercises_url: string;
  nutrition_url: string;
  changelog: ChangelogEntry[];
}

export interface ExerciseDataset {
  version: string;
  updated_at: string;
  exercises: Exercise[];
}

export interface NutritionDataset {
  version: string;
  updated_at: string;
  meals: Meal[];
}

export interface UserProfile {
  name: string;
  gender: Gender;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity: ActivityLevel;
  goal: NutritionGoal;
}

export interface MacroTargets {
  bmr: number;
  tdee: number;
  targetCalories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  deficitOrSurplusPct: number;
}

export interface ProgramConfig {
  level: DifficultyLevel;
  daysPerWeek: DaysPerWeek;
  split: SplitType;
}

export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  repRange: string;
  restSeconds: number;
}

export interface WorkoutDayPlan {
  id: string;
  dayIndex: number;
  title: string;
  subtitle: string;
  focusTag: string;
  estimatedMinutes: number;
  exercises: PlannedExercise[];
}

export interface CompletedSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface WorkoutExerciseLog {
  exerciseId: string;
  exerciseName: string;
  sets: CompletedSet[];
  topEst1RM: number;
  totalVolume: number;
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  completedAt: string; // ISO
  dayPlanId: string;
  dayTitle: string;
  durationSec: number;
  totalVolumeKg: number;
  totalSets: number;
  exercises: WorkoutExerciseLog[];
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface DailyMealPlanState {
  date: string; // YYYY-MM-DD
  selectedMealIds: Record<MealType, string>;
  consumedSlots: MealType[];
}

export interface CachedDatasetBundle {
  version: string;
  updated_at: string;
  changelog: ChangelogEntry[];
  exercises: Exercise[];
  meals: Meal[];
  lastSyncedAt: string;
  remoteManifestUrl: string;
}

export interface AppPersistedState {
  profile: UserProfile;
  programConfig: ProgramConfig;
  workoutLogs: WorkoutSessionLog[];
  weightHistory: WeightEntry[];
  dailyMealPlan: DailyMealPlanState;
  activeDayIndex: number;
  streakDays: number;
  lastWorkoutDate: string | null;
  remoteManifestUrl: string;
}
