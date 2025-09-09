import React from 'react';

type StatsCardProps = {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  accent?: string;
};

export const StatsCard: React.FC<StatsCardProps> = ({ icon, title, value, accent = 'bg-gray-200 text-gray-800' }) => {
  return (
    <div className="relative flex flew-row justify-between items-center rounded-2xl border bg-white/80 p-4 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/60">

      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${accent} shadow-sm`}>{icon}</div>
        <div className="min-w-0">
          <div className="text-sm font-medium text-gray-900">{title}</div>
        </div>
      </div>
      <div className="mt-3 text-3xl font-semibold tracking-tight text-gray-900">{value}</div>
    </div>
  );
};

