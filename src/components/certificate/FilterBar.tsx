import React, { useEffect, useMemo, useState } from 'react';

type CertFilter = '' | 'with' | 'without';

interface Props {
  filters: { search: string; company: string; certFilter: CertFilter };
  companies: string[];
  onChange: (f: Partial<{ search: string; company: string; certFilter: CertFilter }>) => void;
  onClear: () => void;
}

export const FilterBar: React.FC<Props> = ({ filters, companies, onChange, onClear }) => {
  const [searchLocal, setSearchLocal] = useState(filters.search || '');

  useEffect(() => {
    setSearchLocal(filters.search || '');
  }, [filters.search]);

  // Debounce search emit
  useEffect(() => {
    const id = window.setTimeout(() => onChange({ search: searchLocal }), 300);
    return () => window.clearTimeout(id);
  }, [searchLocal, onChange]);

  const companyOptions = useMemo(() => ['All Companies', ...companies], [companies]);

  return (
    // Non-sticky: let the filter bar scroll with content
    <div className="mb-2 rounded-xl border bg-white/90 px-3 py-2 backdrop-blur supports-[backdrop-filter]:bg-white/70">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="flex items-center">
          <input
            value={searchLocal}
            onChange={(e) => setSearchLocal(e.target.value)}
            placeholder="Search by name, ID, or cert…"
            className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <label className="hidden text-xs text-gray-600 sm:block">Company</label>
          <select
            value={filters.company}
            onChange={(e) => onChange({ company: e.target.value })}
            className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Companies</option>
            {companies.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label className="hidden text-xs text-gray-600 sm:block">Status</label>
          <select
            value={filters.certFilter}
            onChange={(e) => onChange({ certFilter: e.target.value as CertFilter })}
            className="w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All</option>
            <option value="with">Has Certificate</option>
            <option value="without">Missing Certificate</option>
          </select>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end">
        {(filters.search || filters.company || filters.certFilter) && (
          <button
            onClick={onClear}
            className="rounded border px-2 py-1 text-xs hover:bg-gray-50"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
};

export default FilterBar;
