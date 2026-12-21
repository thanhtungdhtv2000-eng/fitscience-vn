import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Clock,
  Database,
  Dumbbell,
  ExternalLink,
  Flame,
  Pencil,
  Scale,
  TrendingUp,
} from 'lucide-react';
import type {
  Exercise,
  MacroTargets,
  Meal,
  MealType,
  TabId,
  WorkoutDayPlan,
  WorkoutSessionLog,
} from '../types';
import { GOAL_CONFIG } from '../lib/science';
import type { NutritionGoal } from '../types';
import { CalorieRing } from './CalorieRing';

interface DashboardTabProps {
  userName: string;
  goal: NutritionGoal;
  streakDays: number;
  dataVersion: string;
  macros: MacroTargets;
  consumedMeals: Meal[];
  todayWorkout: WorkoutDayPlan | undefined;
  workoutLogs: WorkoutSessionLog[];
  currentWeightKg: number;
  featuredExercise: Exercise | undefined;
  consumedSlotCount: number;
  totalSlots: number;
  onStartWorkout: (plan: WorkoutDayPlan) => void;
  onNavigateTab: (tab: TabId) => void;
  onSelectExercise: (exercise: Exercise) => void;
  onUpdateUserName: (newName: string) => void;
}

export function DashboardTab({
  userName,
  goal,
  streakDays,
  dataVersion,
  macros,
  consumedMeals,
  todayWorkout,
  workoutLogs,
  currentWeightKg,
  featuredExercise,
  consumedSlotCount,
  totalSlots,
  onStartWorkout,
  onNavigateTab,
  onSelectExercise,
  onUpdateUserName,
}: DashboardTabProps) {
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(userName);

  const commitName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed.length > 0) {
      onUpdateUserName(trimmed);
    } else {
      setNameDraft(userName);
    }
    setIsEditingName(false);
  };
  const consumed = consumedMeals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein_g,
      carbs: acc.carbs + meal.carbs_g,
      fat: acc.fat + meal.fat_g,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const weeklyVolume = workoutLogs
    .slice(-4)
    .reduce((sum, log) => sum + log.totalVolumeKg, 0);

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <img
            src="/icons/apple-touch-icon.png?v=2"
            alt="FitScience VN"
            className="h-11 w-11 flex-shrink-0 rounded-2xl border border-white/15 object-cover shadow-card"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-400">Chào mừng trở lại,</p>
            {isEditingName ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitName();
                }}
                className="mt-1 flex items-center gap-1.5"
              >
                <input
                  type="text"
                  autoFocus
                  maxLength={32}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={commitName}
                  placeholder="Nhập tên của bạn..."
                  className="h-11 w-full max-w-[175px] rounded-xl bg-[#131824] border border-[#C6F432] px-3 text-base font-extrabold text-white focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Lưu tên"
                  className="touch-target flex items-center justify-center rounded-xl bg-[#C6F432] text-[#0A0D14]"
                >
                  <Check className="h-4 w-4" strokeWidth={2.8} />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setNameDraft(userName);
                  setIsEditingName(true);
                }}
                title="Chạm để đổi tên người tập"
                className="group mt-0.5 inline-flex max-w-full items-center gap-2 rounded-xl py-0.5 pr-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432]"
              >
                <h1 className="truncate text-xl font-extrabold tracking-tight text-white">
                  {userName}
                </h1>
                <span className="inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg bg-white/6 text-slate-400 group-hover:bg-[#C6F432]/20 group-hover:text-[#C6F432] transition-colors">
                  <Pencil className="h-3.5 w-3.5" />
                </span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#C6F432]/15 border border-[#C6F432]/30 px-3 py-1">
            <Flame className="h-3.5 w-3.5 text-[#C6F432] fill-[#C6F432]" />
            <span className="text-xs font-bold text-[#C6F432]">{streakDays} ngày Streak</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('profile')}
            className="inline-flex items-center gap-1 rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-300 hover:border-[#C6F432]/40 transition-colors"
          >
            <Database className="h-3 w-3 text-[#C6F432]" />
            <span>Dữ liệu {dataVersion}</span>
          </button>
        </div>
      </header>

      {/* Calorie & Macro Ring */}
      <CalorieRing
        consumedCalories={consumed.calories}
        targetCalories={macros.targetCalories}
        protein={{ current: consumed.protein, target: macros.protein_g }}
        carbs={{ current: consumed.carbs, target: macros.carbs_g }}
        fat={{ current: consumed.fat, target: macros.fat_g }}
      />

      {/* Today's Workout Hero Card */}
      {todayWorkout && (
        <section className="bento-card-highlight p-5 shadow-card">
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C6F432] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0A0D14]">
              <Dumbbell className="h-3 w-3" />
              Buổi tập hôm nay
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-300">
              <Clock className="h-3.5 w-3.5 text-[#C6F432]" />~{todayWorkout.estimatedMinutes} phút
            </span>
          </div>

          <h3 className="text-lg font-extrabold text-white mt-2">{todayWorkout.title}</h3>
          <p className="text-xs text-slate-300 mt-0.5">{todayWorkout.subtitle}</p>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              <span className="font-bold text-white">{todayWorkout.exercises.length}</span> bài tập •{' '}
              <span className="font-bold text-white">
                {todayWorkout.exercises.reduce((s, e) => s + e.sets, 0)}
              </span>{' '}
              hiệp
            </div>
            <button
              type="button"
              onClick={() => onStartWorkout(todayWorkout)}
              className="touch-target inline-flex items-center justify-center gap-2 rounded-2xl bg-[#C6F432] px-5 py-3 text-sm font-extrabold text-[#0A0D14] shadow-glow active:scale-[0.98] transition-transform"
            >
              Bắt đầu tập
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* Bento 2x2 Metrics Grid */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('profile')}
          className="bento-card p-4 text-left hover:bg-[#181F2F] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Tổng Volume gần đây</span>
            <TrendingUp className="h-4 w-4 text-[#C6F432]" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-white tabular-nums">
            {(weeklyVolume / 1000).toFixed(1)}{' '}
            <span className="text-xs font-semibold text-slate-400">tấn</span>
          </p>
          <p className="mt-1 text-[11px] text-[#C6F432]">
            {workoutLogs.length} buổi đã lưu offline
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('nutrition')}
          className="bento-card p-4 text-left hover:bg-[#181F2F] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Cân nặng &amp; Mục tiêu</span>
            <Scale className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <p className="mt-2 text-xl font-extrabold text-white tabular-nums">
            {currentWeightKg}{' '}
            <span className="text-xs font-semibold text-slate-400">kg</span>
          </p>
          <p className="mt-1 text-[11px] text-[#38BDF8] truncate">
            {GOAL_CONFIG[goal].shortLabel} • Đã ăn {consumedSlotCount}/{totalSlots} bữa
          </p>
        </button>
      </div>

      {/* Scientific Note Spotlight */}
      {featuredExercise && (
        <section className="bento-card p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C6F432]">
              <BookOpen className="h-4 w-4" />
              Góc Khoa Học Tháng {featuredExercise.updated_at}
            </div>
            <Award className="h-4 w-4 text-slate-500" />
          </div>
          <h4 className="text-sm font-bold text-white">{featuredExercise.name}</h4>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {featuredExercise.scientific_note}
          </p>
          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onSelectExercise(featuredExercise)}
              className="text-xs font-semibold text-[#C6F432] hover:underline py-1"
            >
              Xem kỹ thuật chuẩn →
            </button>
            <a
              href={featuredExercise.source_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white"
            >
              Nguồn PubMed
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </section>
      )}
    </div>
  );
}

export type { MealType };
