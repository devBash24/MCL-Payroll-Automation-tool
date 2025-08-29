import React from 'react';

type StatsCardProps = {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  subtitle?: string;
  accent?: string; // Tailwind color class for icon tile
  trend?: string; // e.g. "+0%" or "352 max"
  trendColor?: string; // e.g. text-emerald-600
};

export const StatsCard: React.FC<StatsCardProps> = ({ icon, title, value, subtitle, accent = 'bg-gray-200 text-gray-800', trend, trendColor }) => {
  return (
    <div className="relative rounded-2xl border bg-white/80 p-4 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/60">
      {trend && (
        <div className={`absolute right-4 top-4 text-xs font-medium ${trendColor || 'text-gray-500'}`}>↗ {trend}</div>
      )}
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent} shadow-sm`}>{icon}</div>
        <div className="min-w-0">
          <div className="text-sm font-medium text-gray-900">{title}</div>
          {subtitle && <div className="text-xs text-gray-500">{subtitle}</div>}
        </div>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight text-gray-900">{value}</div>
    </div>
  );
};

