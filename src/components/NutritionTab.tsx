import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeftRight,
  BookOpen,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  ActivityLevel,
  DailyMealPlanState,
  Gender,
  MacroTargets,
  Meal,
  MealType,
  NutritionGoal,
  UserProfile,
} from '../types';
import {
  ACTIVITY_MULTIPLIERS,
  GOAL_CONFIG,
  findEquivalentMeals,
} from '../lib/science';

interface NutritionTabProps {
  profile: UserProfile;
  macros: MacroTargets;
  meals: Meal[];
  dailyMealPlan: DailyMealPlanState;
  onUpdateProfile: (next: UserProfile) => void;
  onToggleSlotConsumed: (slot: MealType) => void;
  onSwapMeal: (slot: MealType, newMealId: string) => void;
  onAutoSuggestMeals?: () => void;
}

const SLOT_META: { id: MealType; label: string; timeHint: string }[] = [
  { id: 'breakfast', label: 'Bữa sáng', timeHint: '07:00 - 08:30' },
  { id: 'lunch', label: 'Bữa trưa', timeHint: '11:30 - 13:00' },
  { id: 'dinner', label: 'Bữa tối', timeHint: '18:30 - 20:00' },
  { id: 'snack', label: 'Bữa phụ / Sau tập', timeHint: '16:00 hoặc 21:00' },
];

export function NutritionTab({
  profile,
  macros,
  meals,
  dailyMealPlan,
  onUpdateProfile,
  onToggleSlotConsumed,
  onSwapMeal,
  onAutoSuggestMeals,
}: NutritionTabProps) {
  const [showCalc, setShowCalc] = useState(true);
  const [expandedSlot, setExpandedSlot] = useState<MealType | null>(null);
  const [swapSlot, setSwapSlot] = useState<MealType | null>(null);

  // Local string drafts so users can freely erase & type on desktop and iOS keyboards
  const [ageInput, setAgeInput] = useState(() => String(profile.age));
  const [heightInput, setHeightInput] = useState(() => String(profile.height_cm));
  const [weightInput, setWeightInput] = useState(() => String(profile.weight_kg));
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const parsed = parseInt(ageInput, 10);
    if (parsed !== profile.age) {
      setAgeInput(String(profile.age));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.age]);

  useEffect(() => {
    const parsed = parseInt(heightInput, 10);
    if (parsed !== profile.height_cm) {
      setHeightInput(String(profile.height_cm));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.height_cm]);

  useEffect(() => {
    const parsed = parseFloat(weightInput.replace(',', '.'));
    if (parsed !== profile.weight_kg) {
      setWeightInput(String(profile.weight_kg));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.weight_kg]);

  const handleAgeChange = (raw: string) => {
    const cleaned = raw.replace(/[^\d]/g, '');
    setAgeInput(cleaned);
    const num = parseInt(cleaned, 10);
    if (!Number.isNaN(num) && num >= 12 && num <= 100) {
      onUpdateProfile({ ...profile, age: num });
    }
  };

  const handleAgeBlur = () => {
    const num = parseInt(ageInput, 10);
    const clamped = Number.isNaN(num) ? profile.age : Math.min(100, Math.max(12, num));
    setAgeInput(String(clamped));
    if (clamped !== profile.age) {
      onUpdateProfile({ ...profile, age: clamped });
    }
  };

  const handleHeightChange = (raw: string) => {
    const cleaned = raw.replace(/[^\d]/g, '');
    setHeightInput(cleaned);
    const num = parseInt(cleaned, 10);
    if (!Number.isNaN(num) && num >= 100 && num <= 230) {
      onUpdateProfile({ ...profile, height_cm: num });
    }
  };

  const handleHeightBlur = () => {
    const num = parseInt(heightInput, 10);
    const clamped = Number.isNaN(num)
      ? profile.height_cm
      : Math.min(230, Math.max(100, num));
    setHeightInput(String(clamped));
    if (clamped !== profile.height_cm) {
      onUpdateProfile({ ...profile, height_cm: clamped });
    }
  };

  const handleWeightChange = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.,]/g, '');
    setWeightInput(cleaned);
    const normalized = cleaned.replace(',', '.');
    if (normalized.endsWith('.')) return;
    const num = parseFloat(normalized);
    if (!Number.isNaN(num) && num >= 30 && num <= 220) {
      onUpdateProfile({ ...profile, weight_kg: Math.round(num * 10) / 10 });
    }
  };

  const handleWeightBlur = () => {
    const num = parseFloat(weightInput.replace(',', '.'));
    const clamped = Number.isNaN(num)
      ? profile.weight_kg
      : Math.round(Math.min(220, Math.max(30, num)) * 10) / 10;
    setWeightInput(String(clamped));
    if (clamped !== profile.weight_kg) {
      onUpdateProfile({ ...profile, weight_kg: clamped });
    }
  };

  const handleApplyAndSuggest = () => {
    const ageNum = parseInt(ageInput, 10);
    const heightNum = parseInt(heightInput, 10);
    const weightNum = parseFloat(weightInput.replace(',', '.'));

    const nextAge = Number.isNaN(ageNum) ? profile.age : Math.min(100, Math.max(12, ageNum));
    const nextHeight = Number.isNaN(heightNum)
      ? profile.height_cm
      : Math.min(230, Math.max(100, heightNum));
    const nextWeight = Number.isNaN(weightNum)
      ? profile.weight_kg
      : Math.round(Math.min(220, Math.max(30, weightNum)) * 10) / 10;

    setAgeInput(String(nextAge));
    setHeightInput(String(nextHeight));
    setWeightInput(String(nextWeight));

    onUpdateProfile({
      ...profile,
      age: nextAge,
      height_cm: nextHeight,
      weight_kg: nextWeight,
    });
    onAutoSuggestMeals?.();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const mealMap = useMemo(() => new Map(meals.map((m) => [m.id, m])), [meals]);

  const plannedMeals = useMemo(() => {
    return SLOT_META.map((slot) => {
      const mealId = dailyMealPlan.selectedMealIds[slot.id];
      const meal =
        mealMap.get(mealId) ??
        meals.find((m) => m.meal_type === slot.id) ??
        meals[0];
      return { slot, meal };
    }).filter((item): item is { slot: (typeof SLOT_META)[number]; meal: Meal } => Boolean(item.meal));
  }, [dailyMealPlan.selectedMealIds, mealMap, meals]);

  const plannedTotal = plannedMeals.reduce(
    (acc, { meal }) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein_g,
      carbs: acc.carbs + meal.carbs_g,
      fat: acc.fat + meal.fat_g,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const swapTargetMeal = swapSlot
    ? plannedMeals.find((p) => p.slot.id === swapSlot)?.meal ?? null
    : null;
  const swapAlternatives = useMemo(() => {
    if (!swapTargetMeal) return [];
    return findEquivalentMeals(swapTargetMeal, meals);
  }, [swapTargetMeal, meals]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">
            USDA FoodData Central &amp; Viện Dinh dưỡng
          </p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Dinh dưỡng thông minh
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCalc((v) => !v)}
          className={`touch-target inline-flex items-center gap-1.5 rounded-2xl border px-3.5 text-xs font-bold transition-colors ${
            showCalc
              ? 'bg-[#C6F432] border-[#C6F432] text-[#0A0D14]'
              : 'bg-[#131824] border-white/10 text-slate-200'
          }`}
        >
          <Calculator className="h-4 w-4" />
          TDEE
        </button>
      </header>

      {/* BMR / TDEE / Macro Calculator Card */}
      <section className="bento-card p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-[#C6F432]">Mục tiêu Macro hằng ngày</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              BMR: <strong className="text-white">{macros.bmr}</strong> • TDEE:{' '}
              <strong className="text-white">{macros.tdee}</strong> kcal
            </p>
          </div>
          <span className="rounded-xl bg-[#C6F432]/15 border border-[#C6F432]/30 px-2.5 py-1 text-xs font-extrabold text-[#C6F432] tabular-nums">
            {macros.targetCalories} kcal
          </span>
        </div>

        {/* 3 Macro Targets */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-[#0A0D14] border border-white/8 p-3 text-center">
            <p className="text-[11px] font-semibold text-[#C6F432]">Protein</p>
            <p className="mt-0.5 text-lg font-extrabold text-white tabular-nums">
              {macros.protein_g}g
            </p>
          </div>
          <div className="rounded-2xl bg-[#0A0D14] border border-white/8 p-3 text-center">
            <p className="text-[11px] font-semibold text-[#38BDF8]">Carb</p>
            <p className="mt-0.5 text-lg font-extrabold text-white tabular-nums">
              {macros.carbs_g}g
            </p>
          </div>
          <div className="rounded-2xl bg-[#0A0D14] border border-white/8 p-3 text-center">
            <p className="text-[11px] font-semibold text-[#FB923C]">Fat</p>
            <p className="mt-0.5 text-lg font-extrabold text-white tabular-nums">
              {macros.fat_g}g
            </p>
          </div>
        </div>

        {showCalc && (
          <div className="space-y-3 border-t border-white/8 pt-3">
            {/* Gender */}
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'male', label: 'Nam' },
                  { id: 'female', label: 'Nữ' },
                ] as { id: Gender; label: string }[]
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, gender: g.id })}
                  className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors ${
                    profile.gender === g.id
                      ? 'bg-[#C6F432]/15 border-[#C6F432] text-[#C6F432]'
                      : 'bg-[#0A0D14] border-white/8 text-slate-300'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {/* Body Metrics */}
            <div className="grid grid-cols-3 gap-2">
              <label className="block">
                <span className="text-[11px] text-slate-400">Tuổi</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="25"
                  value={ageInput}
                  onChange={(e) => handleAgeChange(e.target.value)}
                  onBlur={handleAgeBlur}
                  onFocus={(e) => e.currentTarget.select()}
                  className="mt-1 h-11 w-full rounded-xl bg-[#0A0D14] border border-white/10 px-3 text-sm font-bold text-white focus:border-[#C6F432] focus:outline-none tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400">Cao (cm)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="170"
                  value={heightInput}
                  onChange={(e) => handleHeightChange(e.target.value)}
                  onBlur={handleHeightBlur}
                  onFocus={(e) => e.currentTarget.select()}
                  className="mt-1 h-11 w-full rounded-xl bg-[#0A0D14] border border-white/10 px-3 text-sm font-bold text-white focus:border-[#C6F432] focus:outline-none tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-slate-400">Nặng (kg)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="70.0"
                  value={weightInput}
                  onChange={(e) => handleWeightChange(e.target.value)}
                  onBlur={handleWeightBlur}
                  onFocus={(e) => e.currentTarget.select()}
                  className="mt-1 h-11 w-full rounded-xl bg-[#0A0D14] border border-white/10 px-3 text-sm font-bold text-white focus:border-[#C6F432] focus:outline-none tabular-nums"
                />
              </label>
            </div>

            {/* Activity Level */}
            <label className="block">
              <span className="text-[11px] text-slate-400">Mức độ vận động</span>
              <select
                value={profile.activity}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    activity: e.target.value as ActivityLevel,
                  })
                }
                className="mt-1 h-11 w-full rounded-xl bg-[#0A0D14] border border-white/10 px-3 text-xs font-semibold text-white focus:border-[#C6F432] focus:outline-none"
              >
                {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((key) => (
                  <option key={key} value={key} className="bg-[#131824]">
                    {ACTIVITY_MULTIPLIERS[key].label} — {ACTIVITY_MULTIPLIERS[key].desc}
                  </option>
                ))}
              </select>
            </label>

            {/* Goal Pills */}
            <div>
              <p className="text-[11px] text-slate-400 mb-1.5">Mục tiêu thể hình</p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(GOAL_CONFIG) as NutritionGoal[]).map((gKey) => {
                  const cfg = GOAL_CONFIG[gKey];
                  const active = profile.goal === gKey;
                  return (
                    <button
                      key={gKey}
                      type="button"
                      onClick={() => onUpdateProfile({ ...profile, goal: gKey })}
                      className={`min-h-[46px] rounded-xl border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'bg-[#C6F432]/15 border-[#C6F432] text-[#C6F432]'
                          : 'bg-[#0A0D14] border-white/8 text-slate-300'
                      }`}
                    >
                      <p className="text-xs font-bold">{cfg.shortLabel}</p>
                      <p className="text-[10px] opacity-80">
                        {cfg.pctDelta === 0
                          ? 'Giữ TDEE'
                          : `${cfg.pctDelta > 0 ? '+' : ''}${Math.round(cfg.pctDelta * 100)}% TDEE`}
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                <Sparkles className="inline h-3 w-3 text-[#C6F432] mr-1" />
                {GOAL_CONFIG[profile.goal].note}
              </p>

              <button
                type="button"
                onClick={handleApplyAndSuggest}
                className="touch-target mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#C6F432] py-3 text-xs font-extrabold text-[#0A0D14] shadow-glow active:scale-[0.98] transition-transform"
              >
                <Check className="h-4 w-4" strokeWidth={2.8} />
                {savedNotice
                  ? 'Đã lưu chỉ số & cập nhật thực đơn!'
                  : 'Lưu chỉ số & Gợi ý lại thực đơn theo TDEE'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Meal Plan Summary Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-base font-extrabold text-white">Thực đơn Việt giàu đạm hôm nay</h2>
          <p className="text-xs text-slate-400">
            Tổng thực đơn: <strong className="text-white">{plannedTotal.calories} kcal</strong> •{' '}
            <strong className="text-[#C6F432]">{plannedTotal.protein}g P</strong> •{' '}
            <strong className="text-[#38BDF8]">{plannedTotal.carbs}g C</strong> •{' '}
            <strong className="text-[#FB923C]">{plannedTotal.fat}g F</strong>
          </p>
        </div>
      </div>

      {/* Meal Cards */}
      <div className="space-y-3">
        {plannedMeals.map(({ slot, meal }) => {
          const isEaten = dailyMealPlan.consumedSlots.includes(slot.id);
          const isExpanded = expandedSlot === slot.id;

          return (
            <article
              key={slot.id}
              className={`bento-card p-4 transition-colors ${
                isEaten ? 'border-[#C6F432]/35 bg-[#131824]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-[#C6F432]">
                      {slot.label}
                    </span>
                    <span className="text-slate-500">• {slot.timeHint}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-extrabold text-white leading-snug">
                    {meal.name}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                    <span className="rounded-lg bg-white/8 px-2 py-0.5 text-white tabular-nums">
                      {meal.calories} kcal
                    </span>
                    <span className="rounded-lg bg-[#C6F432]/15 px-2 py-0.5 text-[#C6F432] tabular-nums">
                      P {meal.protein_g}g
                    </span>
                    <span className="rounded-lg bg-[#38BDF8]/15 px-2 py-0.5 text-[#38BDF8] tabular-nums">
                      C {meal.carbs_g}g
                    </span>
                    <span className="rounded-lg bg-[#FB923C]/15 px-2 py-0.5 text-[#FB923C] tabular-nums">
                      F {meal.fat_g}g
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400 ml-1">
                      <Clock className="h-3 w-3" />
                      {meal.prep_time_min}p
                    </span>
                  </div>
                </div>

                {/* Mark Eaten Checkbox */}
                <button
                  type="button"
                  onClick={() => onToggleSlotConsumed(slot.id)}
                  aria-label={isEaten ? 'Bỏ đánh dấu đã ăn' : 'Đánh dấu đã ăn'}
                  className={`touch-target flex flex-shrink-0 items-center justify-center rounded-2xl border transition-all active:scale-95 ${
                    isEaten
                      ? 'bg-[#C6F432] border-[#C6F432] text-[#0A0D14]'
                      : 'bg-[#0A0D14] border-white/15 text-slate-400'
                  }`}
                >
                  <Check className="h-5 w-5" strokeWidth={2.8} />
                </button>
              </div>

              {/* Action Row */}
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/6 pt-2.5">
                <button
                  type="button"
                  onClick={() => setExpandedSlot(isExpanded ? null : slot.id)}
                  className="min-h-[40px] inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white"
                >
                  {isExpanded ? (
                    <>
                      Ẩn công thức <ChevronUp className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Nguyên liệu &amp; Nguồn <ChevronDown className="h-4 w-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSwapSlot(slot.id)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-white/6 border border-white/10 px-3 text-xs font-bold text-[#C6F432] hover:bg-white/12 transition-colors"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  Đổi món tương đương
                </button>
              </div>

              {/* Expanded Recipe + Scientific Source */}
              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 space-y-3 border-t border-white/8 pt-3 text-xs">
                      <div>
                        <p className="font-bold text-white mb-1">Nguyên liệu (định lượng chuẩn):</p>
                        <ul className="space-y-1 text-slate-300">
                          {meal.ingredients.map((ing, i) => (
                            <li key={i}>• {ing}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="font-bold text-white mb-1">Cách chế biến nhanh:</p>
                        <ol className="space-y-1 text-slate-300 list-decimal list-inside">
                          {meal.steps.map((st, i) => (
                            <li key={i}>{st}</li>
                          ))}
                        </ol>
                      </div>

                      <div className="rounded-2xl bg-[#0A0D14] border border-white/8 p-3">
                        <p className="inline-flex items-center gap-1 font-bold text-[#C6F432] mb-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          Ghi chú dinh dưỡng khoa học ({meal.updated_at})
                        </p>
                        <p className="text-slate-300 leading-relaxed">{meal.scientific_note}</p>
                        <a
                          href={meal.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#38BDF8] hover:underline"
                        >
                          Nguồn: {meal.source_label}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </article>
          );
        })}
      </div>

      {/* Swap Meal Bottom Sheet */}
      <AnimatePresence>
        {swapSlot && swapTargetMeal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm"
            onClick={() => setSwapSlot(null)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] max-h-[82vh] overflow-y-auto rounded-t-[26px] border-t border-white/10 bg-[#131824] p-5 safe-pb"
            >
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/15" />
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase text-[#C6F432]">
                    Đổi món tương đương Calo / Protein
                  </p>
                  <h3 className="text-base font-extrabold text-white mt-0.5">
                    Thay cho: {swapTargetMeal.name}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Gốc: {swapTargetMeal.calories} kcal • {swapTargetMeal.protein_g}g Protein
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSwapSlot(null)}
                  className="touch-target flex items-center justify-center rounded-2xl bg-white/5 text-slate-300"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-2.5">
                {swapAlternatives.map((alt) => {
                  const calDiff = alt.calories - swapTargetMeal.calories;
                  const proDiff = alt.protein_g - swapTargetMeal.protein_g;
                  return (
                    <button
                      key={alt.id}
                      type="button"
                      onClick={() => {
                        onSwapMeal(swapSlot, alt.id);
                        setSwapSlot(null);
                      }}
                      className="w-full rounded-2xl bg-[#0A0D14] border border-white/10 p-3.5 text-left hover:border-[#C6F432]/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-white">{alt.name}</p>
                        <span className="flex-shrink-0 rounded-lg bg-[#C6F432]/15 px-2 py-0.5 text-[11px] font-bold text-[#C6F432]">
                          Chọn
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-semibold text-white">
                          {alt.calories} kcal{' '}
                          <span className="text-slate-400">
                            ({calDiff >= 0 ? `+${calDiff}` : calDiff})
                          </span>
                        </span>
                        <span className="font-semibold text-[#C6F432]">
                          {alt.protein_g}g P{' '}
                          <span className="opacity-80">
                            ({proDiff >= 0 ? `+${proDiff}` : proDiff})
                          </span>
                        </span>
                        <span className="text-[#38BDF8]">{alt.carbs_g}g C</span>
                        <span className="text-[#FB923C]">{alt.fat_g}g F</span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Nguồn: {alt.source_label} • Nấu {alt.prep_time_min} phút
                      </p>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
