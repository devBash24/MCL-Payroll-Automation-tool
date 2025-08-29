import React from 'react';

type ActionItem = {
  icon: React.ReactNode;
  label: string;
  description?: string;
  onClick?: () => void;
  color?: string; // bg color for icon tile
};

export const QuickActions: React.FC<{ items: ActionItem[] }> = ({ items }) => {
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <button
          key={i}
          onClick={it.onClick}
          className="group flex w-full items-center justify-between rounded-xl border bg-white/80 px-3 py-3 text-left shadow-sm transition hover:shadow backdrop-blur supports-[backdrop-filter]:bg-white/60"
        >
          <div className="flex items-center gap-3">
            <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${it.color || 'bg-gray-200 text-gray-800'} shadow-sm`}>{it.icon}</div>
            <div>
              <div className="text-sm font-medium text-gray-900">{it.label}</div>
              {it.description && <div className="text-xs text-gray-500">{it.description}</div>}
            </div>
          </div>
          <span className="text-gray-400 group-hover:text-gray-600">›</span>
        </button>
      ))}
    </div>
  );
};

