import type {
  DifficultyLevel,
  Exercise,
  PlannedExercise,
  ProgramConfig,
  WorkoutDayPlan,
} from '../types';

function adjustSets(baseSets: number, level: DifficultyLevel): number {
  if (level === 'beginner') return Math.max(2, baseSets - 1);
  if (level === 'advanced') return Math.min(5, baseSets + 1);
  return baseSets;
}

function makePlanItems(
  ids: string[],
  exerciseMap: Map<string, Exercise>,
  level: DifficultyLevel
): PlannedExercise[] {
  return ids
    .map((id) => exerciseMap.get(id))
    .filter((ex): ex is Exercise => Boolean(ex))
    .map((ex) => ({
      exerciseId: ex.id,
      sets: adjustSets(ex.default_sets, level),
      repRange: ex.rep_range,
      restSeconds: ex.rest_seconds,
    }));
}

function estimateMinutes(items: PlannedExercise[]): number {
  const totalSeconds = items.reduce(
    (sum, item) => sum + item.sets * (45 + item.restSeconds),
    300
  );
  return Math.max(35, Math.round(totalSeconds / 60));
}

export function generateWorkoutProgram(
  config: ProgramConfig,
  exercises: Exercise[]
): WorkoutDayPlan[] {
  const map = new Map(exercises.map((e) => [e.id, e]));
  const { split, daysPerWeek, level } = config;

  const pushCore = [
    'barbell-bench-press',
    'incline-dumbbell-press',
    'overhead-dumbbell-press',
    'cable-lateral-raise',
    'overhead-cable-tricep-extension',
    'cable-chest-fly',
  ];

  const pullCore = [
    'weighted-pull-up',
    'chest-supported-row',
    'lat-pulldown',
    'face-pull',
    'incline-dumbbell-curl',
    'hammer-curl',
  ];

  const legsCore = [
    'barbell-back-squat',
    'romanian-deadlift',
    'leg-press-45',
    'seated-leg-curl',
    'standing-calf-raise',
    'cable-crunch',
  ];

  const upperA = [
    'barbell-bench-press',
    'chest-supported-row',
    'incline-dumbbell-press',
    'lat-pulldown',
    'cable-lateral-raise',
    'overhead-cable-tricep-extension',
  ];

  const lowerA = [
    'barbell-back-squat',
    'romanian-deadlift',
    'leg-extension',
    'seated-leg-curl',
    'standing-calf-raise',
    'cable-crunch',
  ];

  const upperB = [
    'overhead-dumbbell-press',
    'weighted-pull-up',
    'cable-chest-fly',
    'seated-cable-row',
    'face-pull',
    'incline-dumbbell-curl',
    'tricep-cable-pushdown',
  ];

  const lowerB = [
    'romanian-deadlift',
    'bulgarian-split-squat',
    'leg-press-45',
    'seated-leg-curl',
    'standing-calf-raise',
    'cable-crunch',
  ];

  const buildDay = (
    id: string,
    dayIndex: number,
    title: string,
    subtitle: string,
    focusTag: string,
    ids: string[]
  ): WorkoutDayPlan => {
    const items = makePlanItems(ids, map, level);
    return {
      id,
      dayIndex,
      title,
      subtitle,
      focusTag,
      estimatedMinutes: estimateMinutes(items),
      exercises: items,
    };
  };

  if (split === 'ppl') {
    const days: WorkoutDayPlan[] = [
      buildDay('ppl-push', 0, 'Buổi 1: Push (Đẩy)', 'Ngực • Vai trước/giữa • Tay sau', 'PUSH', pushCore),
      buildDay('ppl-pull', 1, 'Buổi 2: Pull (Kéo)', 'Xô • Lưng giữa • Vai sau • Tay trước', 'PULL', pullCore),
      buildDay('ppl-legs', 2, 'Buổi 3: Legs & Core', 'Đùi trước • Đùi sau • Mông • Bắp chân', 'LEGS', legsCore),
    ];
    if (daysPerWeek === 4) {
      days.push(
        buildDay(
          'ppl-upper-bonus',
          3,
          'Buổi 4: Upper Hypertrophy',
          'Tăng cường tần suất thân trên (2x/tuần)',
          'UPPER',
          upperB
        )
      );
    }
    return days;
  }

  if (split === 'upper-lower') {
    const days: WorkoutDayPlan[] = [
      buildDay('ul-upper-a', 0, 'Buổi 1: Upper A', 'Tập trung sức mạnh Ngực & Lưng', 'UPPER A', upperA),
      buildDay('ul-lower-a', 1, 'Buổi 2: Lower A', 'Ưu tiên Đùi trước & Squat sâu', 'LOWER A', lowerA),
      buildDay('ul-upper-b', 2, 'Buổi 3: Upper B', 'Ưu tiên Vai, Xô & Cánh tay', 'UPPER B', upperB),
    ];
    if (daysPerWeek === 4) {
      days.push(
        buildDay('ul-lower-b', 3, 'Buổi 4: Lower B', 'Ưu tiên Đùi sau, Mông & Đơn phương', 'LOWER B', lowerB)
      );
    }
    return days;
  }

  // ppl-upper (3 or 4 days — signature hybrid split for optimal 2x upper frequency)
  const hybrid: WorkoutDayPlan[] = [
    buildDay('pplu-push', 0, 'Buổi 1: Push (Đẩy)', 'Ngực trên/giữa • Vai • Tay sau', 'PUSH', pushCore),
    buildDay('pplu-pull', 1, 'Buổi 2: Pull (Kéo)', 'Lưng xô • Vai sau • Tay trước', 'PULL', pullCore),
    buildDay('pplu-legs', 2, 'Buổi 3: Legs (Chân)', 'Squat • RDL • Cô lập đùi & Bắp chân', 'LEGS', legsCore),
  ];

  if (daysPerWeek === 4) {
    hybrid.push(
      buildDay(
        'pplu-upper',
        3,
        'Buổi 4: Upper Hybrid',
        'Đạt tần suất 2x/tuần cho toàn bộ thân trên',
        'UPPER',
        upperA
      )
    );
  }

  return hybrid;
}
