import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Clock,
  Info,
  Plus,
  SkipForward,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import type {
  CompletedSet,
  Exercise,
  WorkoutDayPlan,
  WorkoutExerciseLog,
  WorkoutSessionLog,
} from '../types';
import { calculateEst1RM, formatDuration, getTodayISO } from '../lib/science';

interface ActiveWorkoutModalProps {
  plan: WorkoutDayPlan;
  exercises: Exercise[];
  workoutLogs: WorkoutSessionLog[];
  onInspectExercise: (ex: Exercise) => void;
  onFinish: (log: WorkoutSessionLog) => void;
  onCancel: () => void;
}

interface DraftExerciseState {
  exerciseId: string;
  exerciseName: string;
  restSeconds: number;
  repRange: string;
  sets: CompletedSet[];
}

function NumericCellInput({
  value,
  decimal = false,
  ariaLabel,
  onCommitNumber,
}: {
  value: number;
  decimal?: boolean;
  ariaLabel: string;
  onCommitNumber: (n: number) => void;
}) {
  const [text, setText] = useState(() => (value === 0 ? '' : String(value)));

  useEffect(() => {
    const parsed = parseFloat(text.replace(',', '.'));
    if ((Number.isNaN(parsed) ? 0 : parsed) !== value) {
      setText(value === 0 ? '' : String(value));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <input
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      placeholder="0"
      value={text}
      onChange={(e) => {
        const cleaned = decimal
          ? e.target.value.replace(/[^0-9.,]/g, '')
          : e.target.value.replace(/[^\d]/g, '');
        setText(cleaned);
        const normalized = cleaned.replace(',', '.');
        if (decimal && normalized.endsWith('.')) return;
        const n = decimal ? parseFloat(normalized) : parseInt(normalized, 10);
        onCommitNumber(Number.isNaN(n) ? 0 : n);
      }}
      onFocus={(e) => e.currentTarget.select()}
      aria-label={ariaLabel}
      className="h-11 w-full rounded-xl bg-[#131824] border border-white/10 text-center text-sm font-bold text-white focus:border-[#C6F432] focus:outline-none tabular-nums"
    />
  );
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // ignore audio block
  }
}

export function ActiveWorkoutModal({
  plan,
  exercises,
  workoutLogs,
  onInspectExercise,
  onFinish,
  onCancel,
}: ActiveWorkoutModalProps) {
  const exerciseMap = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  // Lookup last recorded performance per exercise for Progressive Overload
  const previousBestMap = useMemo(() => {
    const map = new Map<string, WorkoutExerciseLog>();
    for (let i = workoutLogs.length - 1; i >= 0; i--) {
      for (const exLog of workoutLogs[i].exercises) {
        if (!map.has(exLog.exerciseId)) {
          map.set(exLog.exerciseId, exLog);
        }
      }
    }
    return map;
  }, [workoutLogs]);

  const [drafts, setDrafts] = useState<DraftExerciseState[]>(() =>
    plan.exercises.map((item) => {
      const ex = exerciseMap.get(item.exerciseId);
      const prev = previousBestMap.get(item.exerciseId);
      const defaultWeight = prev?.sets[0]?.weightKg ?? (ex?.category === 'legs' ? 60 : 20);
      const defaultReps = Number(item.repRange.split('-')[0]) || 10;

      return {
        exerciseId: item.exerciseId,
        exerciseName: ex?.name ?? item.exerciseId,
        restSeconds: item.restSeconds,
        repRange: item.repRange,
        sets: Array.from({ length: item.sets }, (_, idx) => ({
          setNumber: idx + 1,
          weightKg: prev?.sets[idx]?.weightKg ?? defaultWeight,
          reps: prev?.sets[idx]?.reps ?? defaultReps,
          completed: false,
        })),
      };
    })
  );

  const [elapsedSec, setElapsedSec] = useState(0);
  const [restRemaining, setRestRemaining] = useState<number>(0);
  const [restTotal, setRestTotal] = useState<number>(90);
  const [finishedSummary, setFinishedSummary] = useState<WorkoutSessionLog | null>(null);
  const restTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (restRemaining <= 0) {
      if (restTimerRef.current) {
        window.clearInterval(restTimerRef.current);
        restTimerRef.current = null;
      }
      return;
    }

    restTimerRef.current = window.setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          playBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (restTimerRef.current) {
        window.clearInterval(restTimerRef.current);
      }
    };
  }, [restRemaining > 0]);

  const startRestTimer = (seconds: number) => {
    setRestTotal(seconds);
    setRestRemaining(seconds);
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: 'weightKg' | 'reps',
    value: number
  ) => {
    setDrafts((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, j) =>
                j !== setIdx ? s : { ...s, [field]: Math.max(0, value) }
              ),
            }
      )
    );
  };

  const toggleSetComplete = (exIdx: number, setIdx: number) => {
    const current = drafts[exIdx].sets[setIdx];
    const nextCompleted = !current.completed;

    setDrafts((prev) =>
      prev.map((ex, i) =>
        i !== exIdx
          ? ex
          : {
              ...ex,
              sets: ex.sets.map((s, j) =>
                j !== setIdx ? s : { ...s, completed: nextCompleted }
              ),
            }
      )
    );

    if (nextCompleted) {
      startRestTimer(drafts[exIdx].restSeconds);
    }
  };

  const addSet = (exIdx: number) => {
    setDrafts((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              setNumber: ex.sets.length + 1,
              weightKg: last?.weightKg ?? 20,
              reps: last?.reps ?? 10,
              completed: false,
            },
          ],
        };
      })
    );
  };

  const completedSetsCount = drafts.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0
  );
  const totalSetsCount = drafts.reduce((sum, ex) => sum + ex.sets.length, 0);

  const handleFinishSession = () => {
    const exerciseLogs: WorkoutExerciseLog[] = drafts
      .map((ex) => {
        const doneSets = ex.sets.filter((s) => s.completed);
        const setsToUse = doneSets.length > 0 ? doneSets : ex.sets.slice(0, 1);
        const totalVolume = setsToUse.reduce(
          (sum, s) => sum + s.weightKg * s.reps,
          0
        );
        const topEst1RM = setsToUse.reduce(
          (best, s) => Math.max(best, calculateEst1RM(s.weightKg, s.reps)),
          0
        );
        return {
          exerciseId: ex.exerciseId,
          exerciseName: ex.exerciseName,
          sets: setsToUse,
          topEst1RM,
          totalVolume: Math.round(totalVolume),
        };
      })
      .filter((e) => e.totalVolume > 0);

    const sessionLog: WorkoutSessionLog = {
      id: `session-${Date.now()}`,
      date: getTodayISO(),
      completedAt: new Date().toISOString(),
      dayPlanId: plan.id,
      dayTitle: plan.title,
      durationSec: Math.max(60, elapsedSec),
      totalVolumeKg: exerciseLogs.reduce((s, e) => s + e.totalVolume, 0),
      totalSets: completedSetsCount || exerciseLogs.reduce((s, e) => s + e.sets.length, 0),
      exercises: exerciseLogs,
    };

    setFinishedSummary(sessionLog);
  };

  if (finishedSummary) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A0D14]/95 p-5 backdrop-blur-md">
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bento-card-highlight w-full max-w-[390px] p-6 text-center shadow-card"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-[#C6F432] text-[#0A0D14] shadow-glow">
            <Trophy className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-xl font-extrabold text-white">Hoàn thành buổi tập!</h2>
          <p className="mt-1 text-xs text-slate-300">{finishedSummary.dayTitle}</p>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-[#0A0D14] p-3 border border-white/8">
              <p className="text-[11px] text-slate-400">Thời gian</p>
              <p className="mt-1 text-sm font-bold text-white">
                {formatDuration(finishedSummary.durationSec)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#0A0D14] p-3 border border-white/8">
              <p className="text-[11px] text-slate-400">Tổng Volume</p>
              <p className="mt-1 text-sm font-bold text-[#C6F432]">
                {finishedSummary.totalVolumeKg.toLocaleString('vi-VN')} kg
              </p>
            </div>
            <div className="rounded-2xl bg-[#0A0D14] p-3 border border-white/8">
              <p className="text-[11px] text-slate-400">Hiệp đạt</p>
              <p className="mt-1 text-sm font-bold text-white">{finishedSummary.totalSets}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onFinish(finishedSummary)}
            className="touch-target mt-6 w-full rounded-2xl bg-[#C6F432] py-3.5 text-sm font-extrabold text-[#0A0D14] shadow-glow"
          >
            Lưu vào lịch sử &amp; Cập nhật Streak
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      className="fixed inset-0 z-50 mx-auto flex max-w-[430px] flex-col bg-[#0A0D14]"
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-white/10 bg-[#131824]/95 px-4 pb-3 safe-pt backdrop-blur-lg">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Thoát buổi tập"
          className="touch-target flex items-center justify-center rounded-2xl bg-white/5 text-slate-300"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C6F432]">
            Đang tập • {completedSetsCount}/{totalSetsCount} hiệp
          </p>
          <p className="text-sm font-bold text-white flex items-center justify-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span className="tabular-nums">{formatDuration(elapsedSec)}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleFinishSession}
          className="touch-target rounded-2xl bg-[#C6F432] px-4 text-xs font-extrabold text-[#0A0D14]"
        >
          Xong
        </button>
      </header>

      {/* Auto Rest Timer Bar */}
      {restRemaining > 0 && (
        <div className="border-b border-[#C6F432]/25 bg-[#C6F432]/12 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Timer className="h-5 w-5 text-[#C6F432] animate-pulse" />
              <div>
                <p className="text-[11px] font-medium text-slate-300">Nghỉ giữa hiệp (Rest Timer)</p>
                <p className="text-lg font-extrabold text-[#C6F432] tabular-nums">
                  {formatDuration(restRemaining)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRestRemaining((r) => Math.max(5, r - 15))}
                className="min-h-[40px] rounded-xl bg-white/10 px-2.5 text-xs font-bold text-white"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining((r) => r + 15)}
                className="min-h-[40px] rounded-xl bg-white/10 px-2.5 text-xs font-bold text-white"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining(0)}
                className="min-h-[40px] inline-flex items-center gap-1 rounded-xl bg-[#C6F432] px-3 text-xs font-extrabold text-[#0A0D14]"
              >
                <SkipForward className="h-3.5 w-3.5" />
                Bỏ qua
              </button>
            </div>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#C6F432] transition-all duration-500"
              style={{ width: `${Math.min(100, (restRemaining / Math.max(1, restTotal)) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Exercise List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 pb-24">
        <div className="rounded-2xl bg-[#131824] border border-white/8 p-3.5">
          <h2 className="text-base font-extrabold text-white">{plan.title}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{plan.subtitle}</p>
        </div>

        {drafts.map((ex, exIdx) => {
          const prevLog = previousBestMap.get(ex.exerciseId);
          const fullEx = exerciseMap.get(ex.exerciseId);
          const currentDoneVolume = ex.sets
            .filter((s) => s.completed)
            .reduce((sum, s) => sum + s.weightKg * s.reps, 0);
          const beatPrevious =
            prevLog && currentDoneVolume > prevLog.totalVolume && currentDoneVolume > 0;

          return (
            <div key={ex.exerciseId} className="bento-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-sm font-bold text-white">{ex.exerciseName}</h3>
                    {beatPrevious && (
                      <span className="rounded-full bg-[#C6F432]/20 border border-[#C6F432]/40 px-2 py-0.5 text-[10px] font-bold text-[#C6F432]">
                        ↑ Progressive Overload!
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Mục tiêu: {ex.repRange} reps • Nghỉ {ex.restSeconds}s
                  </p>
                  {prevLog && (
                    <p className="text-[11px] text-[#38BDF8] mt-0.5">
                      Lần trước: {prevLog.sets[0]?.weightKg}kg × {prevLog.sets[0]?.reps} (Est 1RM:{' '}
                      {prevLog.topEst1RM}kg)
                    </p>
                  )}
                </div>

                {fullEx && (
                  <button
                    type="button"
                    aria-label="Chi tiết kỹ thuật bài tập"
                    onClick={() => onInspectExercise(fullEx)}
                    className="touch-target flex items-center justify-center rounded-xl bg-white/5 text-slate-300 hover:text-[#C6F432]"
                  >
                    <Info className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Set Table Header */}
              <div className="grid grid-cols-[36px_1fr_1fr_48px] items-center gap-2 text-[11px] font-semibold text-slate-400 px-1">
                <span>Hiệp</span>
                <span className="text-center">Mức tạ (kg)</span>
                <span className="text-center">Số Rep</span>
                <span className="text-center">Đạt</span>
              </div>

              <div className="space-y-2">
                {ex.sets.map((set, setIdx) => (
                  <div
                    key={set.setNumber}
                    className={`grid grid-cols-[36px_1fr_1fr_48px] items-center gap-2 rounded-2xl p-1.5 transition-colors ${
                      set.completed
                        ? 'bg-[#C6F432]/12 border border-[#C6F432]/30'
                        : 'bg-[#0A0D14] border border-white/6'
                    }`}
                  >
                    <span className="text-center text-xs font-bold text-slate-300">
                      #{set.setNumber}
                    </span>

                    <NumericCellInput
                      decimal
                      value={set.weightKg}
                      ariaLabel={`Mức tạ hiệp ${set.setNumber}`}
                      onCommitNumber={(n) => updateSetField(exIdx, setIdx, 'weightKg', n)}
                    />

                    <NumericCellInput
                      value={set.reps}
                      ariaLabel={`Số rep hiệp ${set.setNumber}`}
                      onCommitNumber={(n) => updateSetField(exIdx, setIdx, 'reps', n)}
                    />

                    <button
                      type="button"
                      onClick={() => toggleSetComplete(exIdx, setIdx)}
                      aria-label={`Hoàn thành hiệp ${set.setNumber}`}
                      className={`touch-target flex items-center justify-center rounded-xl transition-all active:scale-95 ${
                        set.completed
                          ? 'bg-[#C6F432] text-[#0A0D14]'
                          : 'bg-white/8 text-slate-400 hover:bg-white/15'
                      }`}
                    >
                      <Check className="h-5 w-5" strokeWidth={2.8} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => addSet(exIdx)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/15 text-xs font-semibold text-slate-300 hover:border-[#C6F432]/40 hover:text-[#C6F432] transition-colors"
              >
                <Plus className="h-4 w-4" />
                Thêm hiệp
              </button>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
