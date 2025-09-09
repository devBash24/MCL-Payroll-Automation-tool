import React from 'react';

type CompanyEntry = {
  name: string;
  count: number;
};

// Repurposed to display a Company List with counts
export const ActivityList: React.FC<{ companies: CompanyEntry[] }> = ({ companies }) => {
  if (!companies || companies.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-gray-500">
        No companies found. Add employees to see company counts.
      </div>
    );
  }
  return (
    <ul className="divide-y divide-gray-100">
      {companies.map((c, i) => (
        <li key={i} className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-500" />
            <div className="text-sm font-medium text-gray-900 uppercase tracking-wide">{c.name || 'Unknown'}</div>
          </div>
          <div className="text-sm text-gray-600">{c.count}</div>
        </li>
      ))}
    </ul>
  );
};
