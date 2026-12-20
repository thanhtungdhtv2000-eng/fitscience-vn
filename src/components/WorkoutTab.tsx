import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Clock,
  Dumbbell,
  Play,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  DaysPerWeek,
  DifficultyLevel,
  Exercise,
  MuscleCategory,
  ProgramConfig,
  SplitType,
  WorkoutDayPlan,
  WorkoutSessionLog,
} from '../types';

interface WorkoutTabProps {
  exercises: Exercise[];
  programConfig: ProgramConfig;
  workoutDays: WorkoutDayPlan[];
  activeDayIndex: number;
  workoutLogs: WorkoutSessionLog[];
  onChangeConfig: (next: ProgramConfig) => void;
  onChangeActiveDay: (idx: number) => void;
  onStartWorkout: (plan: WorkoutDayPlan) => void;
  onSelectExercise: (ex: Exercise) => void;
}

const LEVEL_OPTIONS: { id: DifficultyLevel; label: string }[] = [
  { id: 'beginner', label: 'Mới tập' },
  { id: 'intermediate', label: 'Trung cấp' },
  { id: 'advanced', label: 'Nâng cao' },
];

const SPLIT_OPTIONS: { id: SplitType; label: string; desc: string }[] = [
  { id: 'ppl', label: 'PPL', desc: 'Push • Pull • Legs' },
  { id: 'upper-lower', label: 'Upper/Lower', desc: 'Thân trên • Thân dưới' },
  { id: 'ppl-upper', label: 'PPL + Upper', desc: 'Tối ưu 4 buổi/tuần' },
];

const CATEGORY_TABS: { id: 'all' | MuscleCategory; label: string }[] = [
  { id: 'all', label: 'Tất cả' },
  { id: 'push', label: 'Push' },
  { id: 'pull', label: 'Pull' },
  { id: 'legs', label: 'Legs' },
  { id: 'core', label: 'Core' },
];

export function WorkoutTab({
  exercises,
  programConfig,
  workoutDays,
  activeDayIndex,
  workoutLogs,
  onChangeConfig,
  onChangeActiveDay,
  onStartWorkout,
  onSelectExercise,
}: WorkoutTabProps) {
  const [subView, setSubView] = useState<'schedule' | 'library'>('schedule');
  const [showBuilder, setShowBuilder] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | MuscleCategory>('all');

  const exerciseMap = useMemo(
    () => new Map(exercises.map((e) => [e.id, e])),
    [exercises]
  );

  const safeDayIndex = Math.min(activeDayIndex, Math.max(0, workoutDays.length - 1));
  const selectedDay = workoutDays[safeDayIndex];

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      const matchCat = categoryFilter === 'all' || ex.category === categoryFilter;
      const matchQuery =
        !q ||
        ex.name.toLowerCase().includes(q) ||
        ex.name_en.toLowerCase().includes(q) ||
        ex.primary_muscles.some((m) => m.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });
  }, [exercises, searchQuery, categoryFilter]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">Hypertrophy &amp; Progressive Overload</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">Lịch tập khoa học</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowBuilder((s) => !s)}
          className={`touch-target inline-flex items-center gap-1.5 rounded-2xl border px-3.5 text-xs font-bold transition-colors ${
            showBuilder
              ? 'bg-[#C6F432] border-[#C6F432] text-[#0A0D14]'
              : 'bg-[#131824] border-white/10 text-slate-200'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Tuỳ chỉnh
        </button>
      </header>

      {/* Subview Switcher */}
      <div className="grid grid-cols-2 rounded-2xl bg-[#131824] p-1 border border-white/8">
        <button
          type="button"
          onClick={() => setSubView('schedule')}
          className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors ${
            subView === 'schedule'
              ? 'bg-[#C6F432] text-[#0A0D14]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Lịch của tôi ({programConfig.daysPerWeek} buổi)
        </button>
        <button
          type="button"
          onClick={() => setSubView('library')}
          className={`min-h-[44px] rounded-xl text-xs font-bold transition-colors ${
            subView === 'library'
              ? 'bg-[#C6F432] text-[#0A0D14]'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Thư viện ({exercises.length} bài)
        </button>
      </div>

      {/* Program Builder Drawer */}
      {showBuilder && (
        <section className="bento-card p-4 space-y-4">
          <div>
            <p className="text-xs font-bold text-slate-300 mb-2">Trình độ tập luyện</p>
            <div className="grid grid-cols-3 gap-2">
              {LEVEL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...programConfig, level: opt.id })}
                  className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors ${
                    programConfig.level === opt.id
                      ? 'bg-[#C6F432]/15 border-[#C6F432] text-[#C6F432]'
                      : 'bg-[#0A0D14] border-white/8 text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-300 mb-2">Số buổi / tuần</p>
            <div className="grid grid-cols-2 gap-2">
              {([3, 4] as DaysPerWeek[]).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => onChangeConfig({ ...programConfig, daysPerWeek: days })}
                  className={`min-h-[44px] rounded-xl border text-xs font-bold transition-colors ${
                    programConfig.daysPerWeek === days
                      ? 'bg-[#C6F432]/15 border-[#C6F432] text-[#C6F432]'
                      : 'bg-[#0A0D14] border-white/8 text-slate-300'
                  }`}
                >
                  {days} buổi / tuần
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-bold text-slate-300 mb-2">Kiểu chia lịch (Split)</p>
            <div className="grid grid-cols-3 gap-2">
              {SPLIT_OPTIONS.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => onChangeConfig({ ...programConfig, split: sp.id })}
                  className={`min-h-[54px] rounded-xl border p-2 text-center transition-colors ${
                    programConfig.split === sp.id
                      ? 'bg-[#C6F432]/15 border-[#C6F432] text-[#C6F432]'
                      : 'bg-[#0A0D14] border-white/8 text-slate-300'
                  }`}
                >
                  <p className="text-xs font-extrabold">{sp.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">{sp.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {subView === 'schedule' ? (
        <>
          {/* Day Selector Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {workoutDays.map((day, idx) => {
              const active = idx === safeDayIndex;
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => onChangeActiveDay(idx)}
                  className={`flex-shrink-0 min-h-[48px] rounded-2xl border px-4 py-2 text-left transition-all ${
                    active
                      ? 'bg-[#C6F432] border-[#C6F432] text-[#0A0D14]'
                      : 'bg-[#131824] border-white/8 text-slate-300'
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase opacity-80">{day.focusTag}</p>
                  <p className="text-xs font-extrabold">Buổi {idx + 1}</p>
                </button>
              );
            })}
          </div>

          {/* Selected Day Summary & Start CTA */}
          {selectedDay && (
            <section className="bento-card-highlight p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-white">{selectedDay.title}</h2>
                  <p className="text-xs text-slate-300 mt-0.5">{selectedDay.subtitle}</p>
                  <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Dumbbell className="h-3.5 w-3.5 text-[#C6F432]" />
                      {selectedDay.exercises.length} bài tập
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#C6F432]" />~{selectedDay.estimatedMinutes}{' '}
                      phút
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartWorkout(selectedDay)}
                className="touch-target mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#C6F432] py-3.5 text-sm font-extrabold text-[#0A0D14] shadow-glow active:scale-[0.98] transition-transform"
              >
                <Play className="h-4 w-4 fill-[#0A0D14]" />
                Bắt đầu chế độ Đang tập (Active Workout)
              </button>
            </section>
          )}

          {/* Exercise Cards for Day */}
          {selectedDay && (
            <div className="space-y-2.5">
              {selectedDay.exercises.map((item, index) => {
                const ex = exerciseMap.get(item.exerciseId);
                if (!ex) return null;
                return (
                  <button
                    key={item.exerciseId}
                    type="button"
                    onClick={() => onSelectExercise(ex)}
                    className="bento-card w-full p-4 text-left flex items-center gap-3.5 hover:bg-[#181F2F] transition-colors"
                  >
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-white/5 border border-white/8 text-sm font-extrabold text-[#C6F432]">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-white truncate">{ex.name}</p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {ex.primary_muscles.join(', ')}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                        <span className="rounded-lg bg-[#C6F432]/12 px-2 py-0.5 font-semibold text-[#C6F432]">
                          {item.sets} hiệp × {item.repRange}
                        </span>
                        <span className="text-slate-400">Nghỉ {item.restSeconds}s</span>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-500" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Recent History Mini List */}
          {workoutLogs.length > 0 && (
            <section className="bento-card p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Lịch sử tập gần đây (Progressive Overload)
              </h3>
              <div className="space-y-2">
                {workoutLogs
                  .slice(-3)
                  .reverse()
                  .map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between rounded-2xl bg-[#0A0D14] border border-white/6 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-xs font-bold text-white">{log.dayTitle}</p>
                        <p className="text-[11px] text-slate-400">
                          {log.date} • {log.totalSets} hiệp
                        </p>
                      </div>
                      <span className="text-xs font-extrabold text-[#C6F432] tabular-nums">
                        {log.totalVolumeKg.toLocaleString('vi-VN')} kg
                      </span>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </>
      ) : (
        /* Exercise Library View */
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên bài tập hoặc nhóm cơ..."
              className="h-12 w-full rounded-2xl bg-[#131824] border border-white/10 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-[#C6F432] focus:outline-none"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {CATEGORY_TABS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`min-h-[40px] flex-shrink-0 rounded-xl border px-3.5 text-xs font-bold transition-colors ${
                  categoryFilter === cat.id
                    ? 'bg-[#C6F432] border-[#C6F432] text-[#0A0D14]'
                    : 'bg-[#131824] border-white/8 text-slate-300'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filteredExercises.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelectExercise(ex)}
                className="bento-card w-full p-4 text-left hover:bg-[#181F2F] transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{ex.name}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{ex.name_en}</p>
                  </div>
                  <span className="flex-shrink-0 rounded-lg bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase text-[#C6F432]">
                    {ex.category}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-300 line-clamp-2">{ex.scientific_note}</p>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{ex.primary_muscles[0]}</span>
                  <span className="inline-flex items-center gap-1 text-[#C6F432] font-semibold">
                    <BookOpen className="h-3 w-3" />
                    Chi tiết &amp; Nguồn
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
