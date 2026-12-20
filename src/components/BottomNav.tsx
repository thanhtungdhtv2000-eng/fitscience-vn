import { motion } from 'framer-motion';
import { Dumbbell, Flame, RefreshCw, Utensils } from 'lucide-react';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Flame }[] = [
  { id: 'dashboard', label: 'Tổng quan', icon: Flame },
  { id: 'workout', label: 'Lịch tập', icon: Dumbbell },
  { id: 'nutrition', label: 'Dinh dưỡng', icon: Utensils },
  { id: 'profile', label: 'Cập nhật', icon: RefreshCw },
];

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-[430px] border-t border-white/10 bg-[#0A0D14]/90 backdrop-blur-xl safe-pb"
    >
      <div className="grid grid-cols-4 px-2 pt-2 pb-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className="relative flex min-h-[52px] min-w-[44px] flex-col items-center justify-center gap-1 rounded-2xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432]"
            >
              {isActive && (
                <motion.span
                  layoutId="bottomNavPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-x-2 top-0.5 bottom-0.5 rounded-2xl bg-[#C6F432]/12 border border-[#C6F432]/25"
                />
              )}
              <Icon
                className={`relative z-10 h-5 w-5 transition-colors ${
                  isActive ? 'text-[#C6F432]' : 'text-slate-400'
                }`}
                strokeWidth={isActive ? 2.4 : 1.9}
              />
              <span
                className={`relative z-10 text-[11px] font-semibold tracking-tight transition-colors ${
                  isActive ? 'text-[#C6F432]' : 'text-slate-400'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
