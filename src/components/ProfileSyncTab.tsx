import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  CloudDownload,
  Database,
  History,
  Plus,
  RefreshCw,
  RotateCcw,
  Scale,
  Share,
  Smartphone,
  TrendingUp,
  User,
  Wifi,
} from 'lucide-react';
import type {
  CachedDatasetBundle,
  WeightEntry,
  WorkoutSessionLog,
} from '../types';

interface ProfileSyncTabProps {
  userName: string;
  dataset: CachedDatasetBundle;
  weightHistory: WeightEntry[];
  workoutLogs: WorkoutSessionLog[];
  remoteManifestUrl: string;
  isSyncing: boolean;
  syncMessage: string | null;
  onUpdateUserName: (newName: string) => void;
  onAddWeight: (weightKg: number) => void;
  onChangeRemoteUrl: (url: string) => void;
  onTriggerSync: () => void;
  onResetData: () => void;
}

export function ProfileSyncTab({
  userName,
  dataset,
  weightHistory,
  workoutLogs,
  remoteManifestUrl,
  isSyncing,
  syncMessage,
  onUpdateUserName,
  onAddWeight,
  onChangeRemoteUrl,
  onTriggerSync,
  onResetData,
}: ProfileSyncTabProps) {
  const [nameInput, setNameInput] = useState(userName);
  const [nameSavedHint, setNameSavedHint] = useState(false);
  const latestWeight = weightHistory[weightHistory.length - 1]?.weightKg ?? 70;
  const [weightInput, setWeightInput] = useState(String(latestWeight));

  // Build available strength exercises from workout logs
  const loggedExercises = useMemo(() => {
    const map = new Map<string, string>();
    workoutLogs.forEach((session) => {
      session.exercises.forEach((ex) => {
        map.set(ex.exerciseId, ex.exerciseName);
      });
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [workoutLogs]);

  const [selectedLiftId, setSelectedLiftId] = useState<string>(
    () => loggedExercises[0]?.id ?? 'barbell-bench-press'
  );

  const strengthSeries = useMemo(() => {
    const targetId =
      loggedExercises.some((e) => e.id === selectedLiftId)
        ? selectedLiftId
        : loggedExercises[0]?.id;

    if (!targetId) return [];
    return workoutLogs
      .map((session) => {
        const found = session.exercises.find((e) => e.exerciseId === targetId);
        if (!found) return null;
        return {
          date: session.date.slice(5),
          est1RM: found.topEst1RM,
          volume: found.totalVolume,
        };
      })
      .filter((x): x is { date: string; est1RM: number; volume: number } => Boolean(x));
  }, [workoutLogs, selectedLiftId, loggedExercises]);

  const weightChartData = useMemo(
    () =>
      weightHistory.map((w) => ({
        date: w.date.slice(5),
        weightKg: w.weightKg,
      })),
    [weightHistory]
  );

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(weightInput.replace(',', '.'));
    if (!Number.isNaN(parsed) && parsed >= 30 && parsed <= 220) {
      onAddWeight(Math.round(parsed * 10) / 10);
    }
  };

  return (
    <div className="space-y-4">
      <header>
        <p className="text-xs font-medium text-slate-400">
          Offline-First IndexedDB &amp; Monthly Research Sync
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight text-white">
          Cá nhân &amp; Cập nhật
        </h1>
      </header>

      {/* Trainee Name Profile Card */}
      <section className="bento-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-white">
            <User className="h-4 w-4 text-[#C6F432]" />
            Hồ sơ người tập
          </h2>
          {nameSavedHint && (
            <span className="text-[11px] font-bold text-[#C6F432]">Đã lưu tên mới ✓</span>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = nameInput.trim();
            if (trimmed) {
              onUpdateUserName(trimmed);
              setNameSavedHint(true);
              window.setTimeout(() => setNameSavedHint(false), 2200);
            }
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            maxLength={32}
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Nhập tên người tập..."
            className="h-11 flex-1 rounded-xl bg-[#0A0D14] border border-white/10 px-3 text-sm font-bold text-white focus:border-[#C6F432] focus:outline-none"
          />
          <button
            type="submit"
            className="touch-target rounded-xl bg-[#C6F432] px-4 text-xs font-extrabold text-[#0A0D14]"
          >
            Lưu tên
          </button>
        </form>
      </section>

      {/* Weight Trend Chart */}
      <section className="bento-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-white">
              <Scale className="h-4 w-4 text-[#38BDF8]" />
              Biểu đồ Cân nặng (kg)
            </h2>
            <p className="text-[11px] text-slate-400">
              Gần nhất: <strong className="text-white">{latestWeight} kg</strong>
            </p>
          </div>
          <span className="rounded-xl bg-[#38BDF8]/15 px-2.5 py-1 text-[11px] font-bold text-[#38BDF8]">
            {weightHistory.length} điểm đo
          </span>
        </div>

        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weightChartData} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
              <YAxis
                stroke="#64748B"
                fontSize={11}
                tickLine={false}
                domain={['dataMin - 1', 'dataMax + 1']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#131824',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="weightKg"
                name="Cân nặng (kg)"
                stroke="#38BDF8"
                strokeWidth={2.5}
                fill="url(#weightGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <form onSubmit={handleLogWeight} className="flex gap-2">
          <input
            type="text"
            inputMode="decimal"
            value={weightInput}
            onChange={(e) => setWeightInput(e.target.value.replace(/[^0-9.,]/g, ''))}
            onFocus={(e) => e.currentTarget.select()}
            placeholder="Nhập cân nặng hôm nay..."
            className="h-11 flex-1 rounded-xl bg-[#0A0D14] border border-white/10 px-3 text-sm font-bold text-white focus:border-[#C6F432] focus:outline-none tabular-nums"
          />
          <button
            type="submit"
            className="touch-target inline-flex items-center gap-1.5 rounded-xl bg-[#C6F432] px-4 text-xs font-extrabold text-[#0A0D14]"
          >
            <Plus className="h-4 w-4" />
            Ghi nhận
          </button>
        </form>
      </section>

      {/* Strength Progression Chart */}
      <section className="bento-card p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-white">
            <TrendingUp className="h-4 w-4 text-[#C6F432]" />
            Tiến độ Sức mạnh (Est. 1RM)
          </h2>
        </div>

        {loggedExercises.length > 0 && (
          <select
            value={selectedLiftId}
            onChange={(e) => setSelectedLiftId(e.target.value)}
            className="h-11 w-full rounded-xl bg-[#0A0D14] border border-white/10 px-3 text-xs font-semibold text-white focus:border-[#C6F432] focus:outline-none"
          >
            {loggedExercises.map((ex) => (
              <option key={ex.id} value={ex.id} className="bg-[#131824]">
                {ex.name}
              </option>
            ))}
          </select>
        )}

        <div className="h-44 w-full">
          {strengthSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={strengthSeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis
                  stroke="#64748B"
                  fontSize={11}
                  tickLine={false}
                  domain={['dataMin - 5', 'dataMax + 5']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#131824',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="est1RM"
                  name="Est. 1RM (kg)"
                  stroke="#C6F432"
                  strokeWidth={3}
                  dot={{ fill: '#C6F432', r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-2xl bg-[#0A0D14] text-xs text-slate-400">
              Hoàn thành buổi tập để hiển thị đường tiến độ 1RM.
            </div>
          )}
        </div>
      </section>

      {/* Monthly Data Update Center */}
      <section className="bento-card-highlight p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C6F432]/15 border border-[#C6F432]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#C6F432]">
              <Database className="h-3 w-3" />
              Trung tâm Dữ liệu Khoa học
            </span>
            <h2 className="mt-2 text-base font-extrabold text-white">
              Phiên bản dữ liệu: v{dataset.version}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {dataset.exercises.length} bài tập chuẩn khoa học • {dataset.meals.length} món ăn Việt Nam
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
            <Wifi className="h-3 w-3" />
            Offline Ready
          </span>
        </div>

        <label className="block">
          <span className="text-[11px] font-semibold text-slate-300">
            Remote JSON Manifest URL (GitHub Raw / CDN / Local)
          </span>
          <input
            type="url"
            value={remoteManifestUrl}
            onChange={(e) => onChangeRemoteUrl(e.target.value)}
            placeholder="/data/manifest-data.json"
            className="mt-1 h-11 w-full rounded-xl bg-[#0A0D14] border border-white/12 px-3 text-xs text-white focus:border-[#C6F432] focus:outline-none"
          />
          <button
            type="button"
            onClick={() =>
              onChangeRemoteUrl(
                'https://raw.githubusercontent.com/thanhtungdhtv2000-eng/fitscience-vn/main/public/data/manifest-data.json'
              )
            }
            className="mt-1.5 text-[11px] font-semibold text-[#C6F432] hover:underline"
          >
            Dùng link GitHub chính thức (thanhtungdhtv2000-eng/fitscience-vn)
          </button>
        </label>

        <button
          type="button"
          disabled={isSyncing}
          onClick={onTriggerSync}
          className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-[#C6F432] py-3.5 text-sm font-extrabold text-[#0A0D14] shadow-glow disabled:opacity-60 active:scale-[0.98] transition-transform"
        >
          {isSyncing ? (
            <RefreshCw className="h-4 w-4 animate-spin" />
          ) : (
            <CloudDownload className="h-4 w-4" />
          )}
          {isSyncing ? 'Đang kiểm tra & xác thực Schema...' : 'Kiểm tra & Tải bản cập nhật mới nhất'}
        </button>

        <button
          type="button"
          onClick={async () => {
            try {
              if ('serviceWorker' in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map((r) => r.update()));
              }
            } catch {
              // ignore
            }
            window.location.reload();
          }}
          className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-white/8 border border-white/12 py-2.5 text-xs font-bold text-white hover:bg-white/12 transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#C6F432]" />
          Làm mới giao diện ứng dụng (iOS PWA Reload)
        </button>

        {syncMessage && (
          <div className="flex items-start gap-2 rounded-2xl bg-[#0A0D14] border border-[#C6F432]/25 p-3 text-xs text-slate-200">
            <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-[#C6F432] mt-0.5" />
            <span>{syncMessage}</span>
          </div>
        )}
      </section>

      {/* Monthly Changelog */}
      <section className="bento-card p-4 space-y-3">
        <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-white">
          <History className="h-4 w-4 text-[#C6F432]" />
          Nhật ký thay đổi hàng tháng (Changelog)
        </h3>
        <div className="space-y-3">
          {dataset.changelog.map((entry) => (
            <div
              key={entry.version}
              className="rounded-2xl bg-[#0A0D14] border border-white/8 p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#C6F432]">v{entry.version}</span>
                <span className="text-[11px] text-slate-400">{entry.date}</span>
              </div>
              <p className="mt-1 text-xs font-bold text-white">{entry.summary}</p>
              <ul className="mt-2 space-y-1 text-xs text-slate-300">
                {entry.items.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* iOS Install Guide Card */}
      <section className="bento-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-white">
            <Smartphone className="h-4 w-4 text-[#C6F432]" />
            Cài đặt lên iPhone (iOS)
          </h3>
          <span className="rounded-lg bg-white/6 px-2 py-0.5 text-[10px] font-bold text-slate-300">
            Safari PWA
          </span>
        </div>
        <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside leading-relaxed">
          <li>
            Mở liên kết ứng dụng bằng trình duyệt <strong className="text-white">Safari</strong> trên iPhone.
          </li>
          <li>
            Nhấn biểu tượng <strong className="text-white inline-flex items-center gap-0.5">Chia sẻ <Share className="inline h-3 w-3 text-[#38BDF8]" /></strong> ở thanh dưới cùng.
          </li>
          <li>
            Cuộn xuống chọn <strong className="text-[#C6F432]">Thêm vào MH chính (Add to Home Screen)</strong> → bấm <strong className="text-white">Thêm</strong>.
          </li>
        </ol>
        <p className="text-[11px] text-slate-400">
          Mẹo: Để chạy 100% Offline không cần bật máy tính, hãy deploy bản build lên link HTTPS miễn phí (Vercel / Netlify) rồi cài bằng Safari.
        </p>
      </section>

      {/* Local Data Reset */}
      <div className="pb-2">
        <button
          type="button"
          onClick={onResetData}
          className="touch-target flex w-full items-center justify-center gap-2 rounded-2xl bg-[#131824] border border-white/10 py-3 text-xs font-semibold text-slate-400 hover:text-rose-400 hover:border-rose-500/30 transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Đặt lại dữ liệu mẫu cục bộ
        </button>
      </div>
    </div>
  );
}
