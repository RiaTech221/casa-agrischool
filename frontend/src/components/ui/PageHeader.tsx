import React from 'react';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  eyebrow,
  title,
  subtitle,
  action,
}) => (
  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
    <div>
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
          {eyebrow}
        </p>
      )}
      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
        {title}
      </h1>
      {subtitle && (
        <p className="text-sm sm:text-base text-slate-600 mt-1 max-w-2xl">
          {subtitle}
        </p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
);
