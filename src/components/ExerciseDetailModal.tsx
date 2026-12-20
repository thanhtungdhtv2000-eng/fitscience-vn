import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Dumbbell,
  ExternalLink,
  X,
} from 'lucide-react';
import type { Exercise } from '../types';

interface ExerciseDetailModalProps {
  exercise: Exercise | null;
  onClose: () => void;
}

const DIFFICULTY_LABEL: Record<Exercise['difficulty'], string> = {
  beginner: 'Cơ bản',
  intermediate: 'Trung cấp',
  advanced: 'Nâng cao',
};

export function ExerciseDetailModal({ exercise, onClose }: ExerciseDetailModalProps) {
  return (
    <AnimatePresence>
      {exercise && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[430px] max-h-[88vh] overflow-y-auto rounded-t-[26px] border-t border-white/10 bg-[#131824] p-5 safe-pb"
          >
            {/* Drag Handle */}
            <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/15" />

            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  <span className="rounded-full bg-[#C6F432]/15 border border-[#C6F432]/30 px-2.5 py-0.5 text-[11px] font-bold uppercase text-[#C6F432]">
                    {exercise.category}
                  </span>
                  <span className="rounded-full bg-white/5 border border-white/10 px-2.5 py-0.5 text-[11px] text-slate-300">
                    {DIFFICULTY_LABEL[exercise.difficulty]}
                  </span>
                  <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-400">
                    Cập nhật {exercise.updated_at}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-white leading-snug">
                  {exercise.name}
                </h2>
                <p className="text-xs text-slate-400">{exercise.name_en}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={onClose}
                className="touch-target flex items-center justify-center rounded-2xl bg-white/5 text-slate-300 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quick Spec Strip */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[#0A0D14] border border-white/8 p-3">
                <p className="text-[11px] text-slate-400">Hiệp × Rep</p>
                <p className="mt-0.5 text-sm font-bold text-white">
                  {exercise.default_sets} × {exercise.rep_range}
                </p>
              </div>
              <div className="rounded-2xl bg-[#0A0D14] border border-white/8 p-3">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Clock className="h-3 w-3 text-[#C6F432]" /> Nghỉ
                </p>
                <p className="mt-0.5 text-sm font-bold text-white">{exercise.rest_seconds} giây</p>
              </div>
              <div className="rounded-2xl bg-[#0A0D14] border border-white/8 p-3">
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Dumbbell className="h-3 w-3 text-[#38BDF8]" /> Dụng cụ
                </p>
                <p className="mt-0.5 text-xs font-semibold text-white truncate">
                  {exercise.equipment}
                </p>
              </div>
            </div>

            {/* Muscles */}
            <div className="mt-4 rounded-2xl bg-[#0A0D14] border border-white/8 p-4 space-y-2.5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C6F432]">
                  Nhóm cơ chính
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {exercise.primary_muscles.map((m) => (
                    <span
                      key={m}
                      className="rounded-xl bg-[#C6F432]/12 border border-[#C6F432]/25 px-2.5 py-1 text-xs font-semibold text-[#C6F432]"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
              {exercise.secondary_muscles.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Nhóm cơ phụ hỗ trợ
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {exercise.secondary_muscles.map((m) => (
                      <span
                        key={m}
                        className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-1 text-xs text-slate-300"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Technique Cues */}
            <div className="mt-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white mb-2">
                <CheckCircle2 className="h-4 w-4 text-[#C6F432]" />
                Kỹ thuật chuẩn (Cues)
              </h3>
              <ul className="space-y-2">
                {exercise.cues.map((cue, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-2xl bg-[#0A0D14]/70 border border-white/6 p-3 text-xs leading-relaxed text-slate-200"
                  >
                    <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-[#C6F432]/15 text-[11px] font-bold text-[#C6F432]">
                      {idx + 1}
                    </span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Common Mistakes */}
            <div className="mt-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white mb-2">
                <AlertTriangle className="h-4 w-4 text-rose-400" />
                Lỗi sai cần tránh
              </h3>
              <ul className="space-y-2">
                {exercise.common_mistakes.map((mistake, idx) => (
                  <li
                    key={idx}
                    className="rounded-2xl bg-rose-500/8 border border-rose-500/20 p-3 text-xs leading-relaxed text-rose-100"
                  >
                    • {mistake}
                  </li>
                ))}
              </ul>
            </div>

            {/* Scientific Citation */}
            <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#C6F432]/12 to-[#0A0D14] border border-[#C6F432]/25 p-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C6F432]">
                  <BookOpen className="h-4 w-4" />
                  Bằng chứng Khoa học
                </span>
                <span className="text-[11px] text-slate-400">{exercise.updated_at}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-200">{exercise.scientific_note}</p>
              <a
                href={exercise.source_url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white/8 px-3 py-2 text-xs font-semibold text-[#C6F432] hover:bg-white/12 transition-colors"
              >
                Đọc nghiên cứu gốc (PubMed)
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
