import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent?: 'emerald' | 'amber' | 'sky' | 'rose';
}

const ACCENTS = {
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  sky: 'bg-sky-50 text-sky-700',
  rose: 'bg-rose-50 text-rose-700',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  accent = 'emerald',
}) => (
  <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 flex items-center gap-4 shadow-xs">
    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${ACCENTS[accent]}`}>
      {icon}
    </div>
    <div className="min-w-0">
      <p className="text-2xl font-extrabold text-slate-900 tabular-nums leading-tight">{value}</p>
      <p className="text-xs sm:text-sm text-slate-600 font-medium truncate">{label}</p>
    </div>
  </div>
);
