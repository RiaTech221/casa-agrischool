import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => (
  <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center max-w-lg mx-auto">
    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto mb-4">
      {icon}
    </div>
    <h3 className="text-base sm:text-lg font-bold text-slate-900">{title}</h3>
    <p className="text-sm text-slate-600 mt-1.5">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);
