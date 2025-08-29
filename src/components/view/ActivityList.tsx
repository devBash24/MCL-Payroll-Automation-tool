import React from 'react';

type Activity = {
  label: string;
  ago: string;
  color?: string; // dot color class
};

export const ActivityList: React.FC<{ items: Activity[] }> = ({ items }) => {
  return (
    <ul className="divide-y divide-gray-100">
      {items.map((a, i) => (
        <li key={i} className="flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${a.color || 'bg-gray-400'}`} />
            <div>
              <div className="text-sm font-medium text-gray-900">{a.label}</div>
              <div className="text-xs text-gray-500">{a.ago}</div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
};

