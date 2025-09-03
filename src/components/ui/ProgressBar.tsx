import React from 'react';

export const ProgressBar: React.FC<{ value: number; max: number; label?: string }> = ({ value, max, label }) => {
  const pct = Math.min(100, Math.round(((value || 0) / Math.max(1, max)) * 100));
  return (
    <div className="w-full">
      {label && <div className="mb-1 text-xs text-gray-600">{label}</div>}
      <div className="h-2 w-full rounded bg-gray-200">
        <div className="h-2 rounded bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1 text-right text-[10px] text-gray-500">{pct}%</div>
    </div>
  );
};

