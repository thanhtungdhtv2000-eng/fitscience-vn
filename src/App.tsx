import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, WifiOff } from 'lucide-react';
import type {
  AppPersistedState,
  CachedDatasetBundle,
  Exercise,
  MealType,
  TabId,
  UserProfile,
  WorkoutDayPlan,
  WorkoutSessionLog,
} from './types';
import {
  DEFAULT_APP_STATE,
  loadAppState,
  resetAllLocalData,
  saveAppState,
} from './lib/storage';
import { bootstrapDataset, fetchAndSyncDataset } from './lib/dataSync';
import { calculateMacros, getTodayISO, pickDefaultMealsForTarget } from './lib/science';
import { generateWorkoutProgram } from './lib/programBuilder';
import { BottomNav } from './components/BottomNav';
import { DashboardTab } from './components/DashboardTab';
import { WorkoutTab } from './components/WorkoutTab';
import { NutritionTab } from './components/NutritionTab';
import { ProfileSyncTab } from './components/ProfileSyncTab';
import { ExerciseDetailModal } from './components/ExerciseDetailModal';
import { ActiveWorkoutModal } from './components/ActiveWorkoutModal';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [appState, setAppState] = useState<AppPersistedState>(DEFAULT_APP_STATE);
  const [dataset, setDataset] = useState<CachedDatasetBundle | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [activeWorkoutPlan, setActiveWorkoutPlan] = useState<WorkoutDayPlan | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const savedState = await loadAppState();
        const bundle = await bootstrapDataset(savedState.remoteManifestUrl);
        if (!active) return;

        // Ensure selectedMealIds exist in loaded dataset
        const mealIds = new Set(bundle.meals.map((m) => m.id));
        const hasMissing = (['breakfast', 'lunch', 'dinner', 'snack'] as MealType[]).some(
          (slot) => !mealIds.has(savedState.dailyMealPlan.selectedMealIds[slot])
        );

        const nextState: AppPersistedState = hasMissing
          ? {
              ...savedState,
              dailyMealPlan: {
                ...savedState.dailyMealPlan,
                selectedMealIds: pickDefaultMealsForTarget(
                  bundle.meals,
                  calculateMacros(savedState.profile).targetCalories
                ),
              },
            }
          : savedState;

        setAppState(nextState);
        setDataset(bundle);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Không thể khởi tạo dữ liệu cục bộ.'
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const persistState = (updater: (prev: AppPersistedState) => AppPersistedState) => {
    setAppState((prev) => {
      const next = updater(prev);
      saveAppState(next).catch(() => {});
      return next;
    });
  };

  const macros = useMemo(() => calculateMacros(appState.profile), [appState.profile]);

  const workoutDays = useMemo(() => {
    if (!dataset) return [];
    return generateWorkoutProgram(appState.programConfig, dataset.exercises);
  }, [dataset, appState.programConfig]);

  const todayWorkout =
    workoutDays[Math.min(appState.activeDayIndex, Math.max(0, workoutDays.length - 1))];

  const consumedMeals = useMemo(() => {
    if (!dataset) return [];
    const map = new Map(dataset.meals.map((m) => [m.id, m]));
    return appState.dailyMealPlan.consumedSlots
      .map((slot) => map.get(appState.dailyMealPlan.selectedMealIds[slot]))
      .filter((m): m is NonNullable<typeof m> => Boolean(m));
  }, [dataset, appState.dailyMealPlan]);

  const handleUpdateProfile = (nextProfile: UserProfile) => {
    persistState((prev) => ({
      ...prev,
      profile: nextProfile,
    }));
  };

  const handleToggleSlotConsumed = (slot: MealType) => {
    persistState((prev) => {
      const exists = prev.dailyMealPlan.consumedSlots.includes(slot);
      const nextSlots = exists
        ? prev.dailyMealPlan.consumedSlots.filter((s) => s !== slot)
        : [...prev.dailyMealPlan.consumedSlots, slot];
      return {
        ...prev,
        dailyMealPlan: {
          ...prev.dailyMealPlan,
          consumedSlots: nextSlots,
        },
      };
    });
  };

  const handleSwapMeal = (slot: MealType, newMealId: string) => {
    persistState((prev) => ({
      ...prev,
      dailyMealPlan: {
        ...prev.dailyMealPlan,
        selectedMealIds: {
          ...prev.dailyMealPlan.selectedMealIds,
          [slot]: newMealId,
        },
      },
    }));
  };

  const handleFinishWorkout = (log: WorkoutSessionLog) => {
    const today = getTodayISO();
    persistState((prev) => {
      const nextDayIndex =
        workoutDays.length > 0 ? (prev.activeDayIndex + 1) % workoutDays.length : 0;
      const shouldIncrementStreak = prev.lastWorkoutDate !== today;
      return {
        ...prev,
        workoutLogs: [...prev.workoutLogs, log],
        activeDayIndex: nextDayIndex,
        streakDays: shouldIncrementStreak ? prev.streakDays + 1 : prev.streakDays,
        lastWorkoutDate: today,
      };
    });
    setActiveWorkoutPlan(null);
    setActiveTab('dashboard');
  };

  const handleAddWeight = (weightKg: number) => {
    const today = getTodayISO();
    persistState((prev) => {
      const filtered = prev.weightHistory.filter((w) => w.date !== today);
      return {
        ...prev,
        profile: { ...prev.profile, weight_kg: weightKg },
        weightHistory: [...filtered, { date: today, weightKg }],
      };
    });
  };

  const handleTriggerSync = async () => {
    setIsSyncing(true);
    setSyncMessage(null);
    try {
      const result = await fetchAndSyncDataset(
        appState.remoteManifestUrl,
        dataset?.version
      );
      setDataset(result.bundle);
      setSyncMessage(result.message);
    } catch (err) {
      setSyncMessage(
        err instanceof Error
          ? `Lỗi cập nhật: ${err.message}`
          : 'Không thể kết nối tới Remote JSON URL.'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResetData = async () => {
    const fresh = await resetAllLocalData();
    setAppState(fresh);
    setSyncMessage('Đã khôi phục dữ liệu mẫu cục bộ ban đầu.');
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0D14] text-white">
        <Loader2 className="h-8 w-8 animate-spin text-[#C6F432]" />
        <p className="mt-3 text-sm font-semibold text-slate-300">
          Đang khởi tạo FitScience VN...
        </p>
      </div>
    );
  }

  if (loadError || !dataset) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0A0D14] p-6 text-center text-white">
        <p className="text-base font-bold text-rose-400">Không tải được dữ liệu ứng dụng</p>
        <p className="mt-2 text-xs text-slate-400">{loadError}</p>
      </div>
    );
  }

  const featuredExercise =
    dataset.exercises.find((e) => e.id === 'seated-leg-curl') ?? dataset.exercises[0];

  return (
    <div className="min-h-screen bg-[#06080D] text-white">
      {/* Mobile-First Viewport Frame (375px - 430px centered on larger screens) */}
      <div className="relative mx-auto min-h-screen w-full max-w-[430px] bg-[#0A0D14] shadow-2xl border-x border-white/[0.04]">
        {/* Offline Banner */}
        {!isOnline && (
          <div className="flex items-center justify-center gap-2 bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-xs font-semibold text-amber-200 safe-pt">
            <WifiOff className="h-3.5 w-3.5" />
            Chế độ Offline — Dữ liệu đang chạy từ IndexedDB
          </div>
        )}

        {/* Main Scrollable Area */}
        <main className="px-4 pb-28 safe-pt">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              {activeTab === 'dashboard' && (
                <DashboardTab
                  userName={appState.profile.name}
                  goal={appState.profile.goal}
                  streakDays={appState.streakDays}
                  dataVersion={dataset.version}
                  macros={macros}
                  consumedMeals={consumedMeals}
                  todayWorkout={todayWorkout}
                  workoutLogs={appState.workoutLogs}
                  currentWeightKg={appState.profile.weight_kg}
                  featuredExercise={featuredExercise}
                  consumedSlotCount={appState.dailyMealPlan.consumedSlots.length}
                  totalSlots={4}
                  onStartWorkout={(plan) => setActiveWorkoutPlan(plan)}
                  onNavigateTab={setActiveTab}
                  onSelectExercise={setSelectedExercise}
                  onUpdateUserName={(newName) =>
                    handleUpdateProfile({ ...appState.profile, name: newName })
                  }
                />
              )}

              {activeTab === 'workout' && (
                <WorkoutTab
                  exercises={dataset.exercises}
                  programConfig={appState.programConfig}
                  workoutDays={workoutDays}
                  activeDayIndex={appState.activeDayIndex}
                  workoutLogs={appState.workoutLogs}
                  onChangeConfig={(next) =>
                    persistState((prev) => ({
                      ...prev,
                      programConfig: next,
                      activeDayIndex: 0,
                    }))
                  }
                  onChangeActiveDay={(idx) =>
                    persistState((prev) => ({ ...prev, activeDayIndex: idx }))
                  }
                  onStartWorkout={(plan) => setActiveWorkoutPlan(plan)}
                  onSelectExercise={setSelectedExercise}
                />
              )}

              {activeTab === 'nutrition' && (
                <NutritionTab
                  profile={appState.profile}
                  macros={macros}
                  meals={dataset.meals}
                  dailyMealPlan={appState.dailyMealPlan}
                  onUpdateProfile={handleUpdateProfile}
                  onToggleSlotConsumed={handleToggleSlotConsumed}
                  onSwapMeal={handleSwapMeal}
                  onAutoSuggestMeals={() =>
                    persistState((prev) => ({
                      ...prev,
                      dailyMealPlan: {
                        ...prev.dailyMealPlan,
                        selectedMealIds: pickDefaultMealsForTarget(
                          dataset.meals,
                          calculateMacros(prev.profile).targetCalories
                        ),
                      },
                    }))
                  }
                />
              )}

              {activeTab === 'profile' && (
                <ProfileSyncTab
                  userName={appState.profile.name}
                  dataset={dataset}
                  weightHistory={appState.weightHistory}
                  workoutLogs={appState.workoutLogs}
                  remoteManifestUrl={appState.remoteManifestUrl}
                  isSyncing={isSyncing}
                  syncMessage={syncMessage}
                  onUpdateUserName={(newName) =>
                    handleUpdateProfile({ ...appState.profile, name: newName })
                  }
                  onAddWeight={handleAddWeight}
                  onChangeRemoteUrl={(url) =>
                    persistState((prev) => ({ ...prev, remoteManifestUrl: url }))
                  }
                  onTriggerSync={handleTriggerSync}
                  onResetData={handleResetData}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Fixed Bottom Navigation */}
        <BottomNav activeTab={activeTab} onChange={setActiveTab} />

        {/* Exercise Scientific Detail Sheet */}
        <ExerciseDetailModal
          exercise={selectedExercise}
          onClose={() => setSelectedExercise(null)}
        />

        {/* Active Workout Fullscreen Mode */}
        <AnimatePresence>
          {activeWorkoutPlan && (
            <ActiveWorkoutModal
              plan={activeWorkoutPlan}
              exercises={dataset.exercises}
              workoutLogs={appState.workoutLogs}
              onInspectExercise={setSelectedExercise}
              onFinish={handleFinishWorkout}
              onCancel={() => setActiveWorkoutPlan(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
