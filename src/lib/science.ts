import type {
  ActivityLevel,
  MacroTargets,
  Meal,
  MealType,
  NutritionGoal,
  UserProfile,
} from '../types';

export const ACTIVITY_MULTIPLIERS: Record<
  ActivityLevel,
  { factor: number; label: string; desc: string }
> = {
  sedentary: {
    factor: 1.2,
    label: 'Ít vận động',
    desc: 'Ngồi văn phòng, ít đi lại',
  },
  light: {
    factor: 1.375,
    label: 'Nhẹ (1-3 buổi/tuần)',
    desc: 'Tập nhẹ hoặc đi bộ nhiều',
  },
  moderate: {
    factor: 1.55,
    label: 'Vừa (3-4 buổi/tuần)',
    desc: 'Tập gym đều đặn 3-4 buổi',
  },
  active: {
    factor: 1.725,
    label: 'Năng động (5-6 buổi/tuần)',
    desc: 'Tập nặng gần như mỗi ngày',
  },
  very_active: {
    factor: 1.9,
    label: 'Vận động viên',
    desc: 'Tập 2 buổi/ngày hoặc lao động nặng',
  },
};

export const GOAL_CONFIG: Record<
  NutritionGoal,
  {
    label: string;
    shortLabel: string;
    pctDelta: number;
    proteinPerKg: number;
    fatPerKg: number;
    note: string;
  }
> = {
  cut: {
    label: 'Giảm mỡ bền vững (-20%)',
    shortLabel: 'Giảm mỡ',
    pctDelta: -0.2,
    proteinPerKg: 2.1,
    fatPerKg: 0.75,
    note: 'Giảm ~0.5-0.7% cân nặng/tuần, bảo toàn tối đa cơ bắp (Helms et al., 2014).',
  },
  mini_cut: {
    label: 'Mini-Cut siết nhanh (-25%)',
    shortLabel: 'Mini-Cut',
    pctDelta: -0.25,
    proteinPerKg: 2.3,
    fatPerKg: 0.65,
    note: 'Áp dụng ngắn hạn 4-6 tuần với đạm cao để chống mất cơ.',
  },
  maintain: {
    label: 'Giữ cân / Tái cấu trúc (0%)',
    shortLabel: 'Giữ cân',
    pctDelta: 0,
    proteinPerKg: 1.85,
    fatPerKg: 0.85,
    note: 'Ổn định cân nặng, cải thiện sức mạnh và tỷ lệ cơ/mỡ (Recomp).',
  },
  lean_bulk: {
    label: 'Tăng cơ nạc (+12%)',
    shortLabel: 'Tăng cơ',
    pctDelta: 0.12,
    proteinPerKg: 1.9,
    fatPerKg: 0.9,
    note: 'Thặng dư nhẹ +10-15% giúp tối ưu phì đại cơ và hạn chế tích mỡ thừa.',
  },
};

/**
 * Mifflin-St Jeor BMR + Evidence-based Sports Nutrition Macro Split (ISSN / Helms)
 */
export function calculateMacros(profile: UserProfile): MacroTargets {
  const { gender, weight_kg, height_cm, age, activity, goal } = profile;
  const baseBmr = 10 * weight_kg + 6.25 * height_cm - 5 * age;
  const bmr = Math.round(gender === 'male' ? baseBmr + 5 : baseBmr - 161);
  const tdee = Math.round(bmr * ACTIVITY_MULTIPLIERS[activity].factor);

  const goalRule = GOAL_CONFIG[goal];
  const targetCalories = Math.max(
    1200,
    Math.round(tdee * (1 + goalRule.pctDelta))
  );

  const protein_g = Math.round(weight_kg * goalRule.proteinPerKg);
  const fat_g = Math.max(40, Math.round(weight_kg * goalRule.fatPerKg));
  const remainingCalories = Math.max(160, targetCalories - protein_g * 4 - fat_g * 9);
  const carbs_g = Math.round(remainingCalories / 4);

  return {
    bmr,
    tdee,
    targetCalories,
    protein_g,
    carbs_g,
    fat_g,
    deficitOrSurplusPct: Math.round(goalRule.pctDelta * 100),
  };
}

/** Epley Formula for Estimated 1RM */
export function calculateEst1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

/**
 * Finds swap alternatives for a given meal sorted by closest Calorie + Protein similarity.
 */
export function findEquivalentMeals(currentMeal: Meal, allMeals: Meal[]): Meal[] {
  const sameSlot = allMeals.filter(
    (m) => m.meal_type === currentMeal.meal_type && m.id !== currentMeal.id
  );
  const pool =
    sameSlot.length >= 2
      ? sameSlot
      : allMeals.filter((m) => m.id !== currentMeal.id);

  return [...pool].sort((a, b) => {
    const scoreA =
      Math.abs(a.calories - currentMeal.calories) / 15 +
      Math.abs(a.protein_g - currentMeal.protein_g) * 2.5;
    const scoreB =
      Math.abs(b.calories - currentMeal.calories) / 15 +
      Math.abs(b.protein_g - currentMeal.protein_g) * 2.5;
    return scoreA - scoreB;
  });
}

export function pickDefaultMealsForTarget(
  meals: Meal[],
  targetCalories: number
): Record<MealType, string> {
  const slotWeights: Record<MealType, number> = {
    breakfast: 0.24,
    lunch: 0.31,
    dinner: 0.29,
    snack: 0.16,
  };

  const result = {} as Record<MealType, string>;
  (['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).forEach((slot) => {
    const candidates = meals.filter((m) => m.meal_type === slot);
    const idealCal = targetCalories * slotWeights[slot];
    if (candidates.length === 0) {
      result[slot] = meals[0]?.id ?? '';
      return;
    }
    const best = [...candidates].sort(
      (a, b) => Math.abs(a.calories - idealCal) - Math.abs(b.calories - idealCal)
    )[0];
    result[slot] = best.id;
  });

  return result;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
