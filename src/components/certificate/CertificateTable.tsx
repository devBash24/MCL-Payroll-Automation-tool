import React from 'react';

export type CertificateRow = {
  id: string;
  firstName: string;
  lastName: string;
  company: string;
  certificateNo: string;
};

interface SortConfig {
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

interface FilterConfig {
  search: string;
  company: string;
  certFilter: 'with' | 'without' | '';
}

export const CertificateTable: React.FC<{
  rows: CertificateRow[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  companies: string[];
  filters: FilterConfig;
  sort: SortConfig;
  isLoading?: boolean;
  onPageChange: (page: number) => void;
  onSortChange: (sortBy: string, sortOrder: 'asc' | 'desc') => void;
  onFilterChange: (filters: Partial<FilterConfig>) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}> = ({ 
  rows, 
  page, 
  pageSize, 
  total, 
  totalPages,
  hasNext,
  hasPrev,
  companies,
  filters,
  sort,
  isLoading = false,
  onPageChange, 
  onSortChange,
  onFilterChange,
  onEdit, 
  onDelete 
}) => {
  const go = (p: number) => {
    const np = Math.min(Math.max(1, p), totalPages);
    if (np !== page) onPageChange(np);
  };

  const handleSort = (field: string) => {
    const newOrder = sort.sortBy === field && sort.sortOrder === 'asc' ? 'desc' : 'asc';
    onSortChange(field, newOrder);
  };

  const getSortIcon = (field: string) => {
    if (sort.sortBy !== field) return '↕';
    return sort.sortOrder === 'asc' ? '↑' : '↓';
  };

  return (
    <div className="mt-4 space-y-4">
      {/* Filter Toolbar */}
      <div className="rounded-2xl border bg-white/80 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/60 p-4">
        <div className="flex items-center justify-between mb-4">
          
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onFilterChange({ search: e.target.value })}
              placeholder="Search by name, ID, or company..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Company Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
            <select
              value={filters.company}
              onChange={(e) => onFilterChange({ company: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Companies</option>
              {companies.map((company) => (
                <option key={company} value={company}>{company}</option>
              ))}
            </select>
          </div>

          {/* Certificate Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Certificate Status</label>
            <select
              value={filters.certFilter}
              onChange={(e) => onFilterChange({ certFilter: e.target.value as 'with' | 'without' | '' })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All</option>
              <option value="with">With Certificate</option>
              <option value="without">Without Certificate</option>
            </select>
          </div>


                </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border bg-white/80 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/60 flex flex-col">
        <div className="overflow-x-auto flex-1 min-h-[420px] relative">
          {isLoading && (
            <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10">
              <div className="text-gray-500">Loading...</div>
            </div>
          )}
          <table className="min-w-full divide-y divide-gray-100">
            <thead>
              <tr className="text-left text-xs font-semibold text-gray-600">
                <SortableTh field="id" sort={sort} onSort={handleSort}>ID</SortableTh>
                <SortableTh field="first_name" sort={sort} onSort={handleSort}>First Name</SortableTh>
                <SortableTh field="last_name" sort={sort} onSort={handleSort}>Last Name</SortableTh>
                <SortableTh field="company" sort={sort} onSort={handleSort}>Company</SortableTh>
                <SortableTh field="cert_number" sort={sort} onSort={handleSort}>Certificate Number</SortableTh>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.length === 0 && !isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                    No data found
                  </td>
                </tr>
              ) : (
                rows.map((r) => (
                  <tr key={r.id} className="text-sm text-gray-800 hover:bg-gray-50">
                    <Td>{r.id}</Td>
                    <Td className="uppercase tracking-wide">{r.firstName}</Td>
                    <Td className="uppercase tracking-wide">{r.lastName}</Td>
                    <Td className="uppercase tracking-wide">{r.company}</Td>
                    <Td className="uppercase tracking-wide">{r.certificateNo || '-'}</Td>
                    <Td className="text-right">
                      <div className="inline-flex items-center gap-3 pr-2">
                        <button aria-label="Edit" className="text-blue-600 hover:text-blue-700" onClick={() => onEdit(r.id)}>
                          <IconEdit />
                        </button>
                        <button aria-label="Delete" className="text-rose-600 hover:text-rose-700" onClick={() => onDelete(r.id)}>
                          <IconTrash />
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* Enhanced Pagination */}
        <div className="flex items-center justify-between gap-3 border-t px-4 py-3 text-sm text-gray-700">
          <div className="flex items-center gap-4">
            <span>Page {page} of {totalPages} · {total} rows</span>
            {total > 0 && (
              <span className="text-gray-500">
                Showing {((page - 1) * pageSize) + 1}-{Math.min(page * pageSize, total)} of {total}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              className="rounded-lg border px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => go(1)}
              disabled={!hasPrev}
            >
              First
            </button>
            <button
              className="rounded-lg border px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => go(page - 1)}
              disabled={!hasPrev}
            >
              Prev
            </button>
            
            {/* Page Numbers */}
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pageNum = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
              if (pageNum > totalPages) return null;
              return (
                <button
                  key={pageNum}
                  className={`rounded-lg border px-2.5 py-1 text-sm ${
                    pageNum === page 
                      ? 'bg-blue-600 text-white border-blue-600' 
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                  onClick={() => go(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            
            <button
              className="rounded-lg border px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => go(page + 1)}
              disabled={!hasNext}
            >
              Next
            </button>
            <button
              className="rounded-lg border px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={() => go(totalPages)}
              disabled={!hasNext}
            >
              Last
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={`px-4 py-3 ${className || ''}`}>{children}</th>;
}

function SortableTh({ 
  children, 
  field, 
  sort, 
  onSort, 
  className 
}: { 
  children: React.ReactNode; 
  field: string;
  sort: SortConfig;
  onSort: (field: string) => void;
  className?: string;
}) {
  const getSortIcon = () => {
    if (sort.sortBy !== field) return '↕';
    return sort.sortOrder === 'asc' ? '↑' : '↓';
  };

  return (
    <th className={`px-4 py-3 cursor-pointer hover:bg-gray-50 select-none ${className || ''}`}>
      <div 
        className="flex items-center justify-between"
        onClick={() => onSort(field)}
      >
        <span>{children}</span>
        <span className={`text-gray-400 ml-1 ${sort.sortBy === field ? 'text-blue-600' : ''}`}>
          {getSortIcon()}
        </span>
      </div>
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-4 ${className || ''}`}>{children}</td>;
}

function IconEdit() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z"/>
    </svg>
  );
}
function IconTrash() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>
    </svg>
  );
}


