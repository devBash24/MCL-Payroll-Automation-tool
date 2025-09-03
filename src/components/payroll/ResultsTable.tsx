import React, { useMemo, useState, useEffect } from 'react';
import { usePayroll } from '../../context/payrollContext';
import type { IPayrollRow, IPayrollSummary } from '../../types/types';

export const ResultsTable: React.FC = () => {
  const { files } = usePayroll();
  const doneFiles = files.filter((f) => f.status === 'done' && (f.rows?.length || 0) > 0);

  const [activeFileId, setActiveFileId] = useState<string | null>(doneFiles[0]?.id || null);
  const [pageByFile, setPageByFile] = useState<Record<string, number>>({});
  const pageSize = 10;

  useEffect(() => {
    // Ensure active file is valid if list changes
    if (!activeFileId && doneFiles.length) setActiveFileId(doneFiles[0].id);
    if (activeFileId && !doneFiles.find((f) => f.id === activeFileId)) {
      setActiveFileId(doneFiles[0]?.id || null);
    }
  }, [doneFiles, activeFileId]);

  const activeFile = useMemo(() => doneFiles.find((f) => f.id === activeFileId) || doneFiles[0], [doneFiles, activeFileId]);

  if (!doneFiles.length || !activeFile) return null;

  const rows: IPayrollRow[] = activeFile.rows || [];
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(pageByFile[activeFile.id] || 1, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);

  const summary: IPayrollSummary = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        total_employee: acc.total_employee + 1,
        total_salary: acc.total_salary + (r.salary || 0),
        total_ee: acc.total_ee + (r.ee || 0),
        total_er: acc.total_er + (r.er || 0),
        total_contributions: acc.total_contributions + (r.total_contribution || 0),
      }),
      { total_employee: 0, total_salary: 0, total_ee: 0, total_er: 0, total_contributions: 0 }
    );
  }, [rows]);

  const setPage = (fileId: string, page: number) => {
    setPageByFile((prev) => ({ ...prev, [fileId]: Math.min(Math.max(1, page), Math.ceil((activeFile.rows?.length || 0) / pageSize) || 1) }));
  };

  return (
    <div className="space-y-4">
      {/* Tabs header */}
      <div className="flex flex-wrap gap-2">
        {doneFiles.map((f) => (
          <button
            key={f.id}
            className={`rounded-full border px-3 py-1 text-sm ${f.id === activeFile.id ? 'bg-brand-600 text-white border-brand-600' : 'bg-white hover:bg-gray-50'}`}
            onClick={() => { setActiveFileId(f.id); setPage(f.id, 1); }}
          >
            {f.name}
          </button>
        ))}
      </div>

      {/* Per-file summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <SummaryCard label="Total Employees" value={summary.total_employee} />
        <SummaryCard label="Total Salary" value={summary.total_salary} prefix="$" />
        <SummaryCard label="Total EE" value={summary.total_ee} prefix="$" />
        <SummaryCard label="Total ER" value={summary.total_er} prefix="$" />
        <SummaryCard label="Total Contributions" value={summary.total_contributions} prefix="$" />
      </div>

      {/* Paged table */}
      <div className="rounded-xl border bg-white p-3 shadow">
        <div className="font-semibold text-sm mb-2">{activeFile.name}</div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs">
            <thead className="text-gray-600">
              <tr>
                <th className="py-2 px-2 text-left">ID</th>
                <th className="py-2 px-2 text-left">First</th>
                <th className="py-2 px-2 text-left">Last</th>
                <th className="py-2 px-2 text-right">Salary</th>
                <th className="py-2 px-2 text-right">EE</th>
                <th className="py-2 px-2 text-right">ER</th>
                <th className="py-2 px-2 text-right">Voluntary</th>
                <th className="py-2 px-2 text-right">Vol %</th>
                <th className="py-2 px-2 text-right">Total</th>
                <th className="py-2 px-2 text-left">Cert</th>
                <th className="py-2 px-2 text-left">Company</th>
                <th className="py-2 px-2 text-left">Note</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r) => (
                <tr key={`${activeFile.id}-${r.id}`} className="border-t">
                  <td className="py-1 px-2">{r.id}</td>
                  <td className="py-1 px-2">{r.first_name}</td>
                  <td className="py-1 px-2">{r.last_name}</td>
                  <td className="py-1 px-2 text-right">{r.salary.toLocaleString()}</td>
                  <td className="py-1 px-2 text-right">{r.ee.toLocaleString()}</td>
                  <td className="py-1 px-2 text-right">{r.er.toLocaleString()}</td>
                  <td className="py-1 px-2 text-right">{r.voluntary_contribution.toLocaleString()}</td>
                  <td className="py-1 px-2 text-right">{r.voluntary_percentage}%</td>
                  <td className="py-1 px-2 text-right">{r.total_contribution.toLocaleString()}</td>
                  <td className="py-1 px-2">{r.cert_number}</td>
                  <td className="py-1 px-2">{r.company}</td>
                  <td className="py-1 px-2 text-xs">
                    {r.note ? (
                      <span className={`rounded px-2 py-0.5 ${r.note.includes('missing') || r.note.includes('new') ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                        {r.note}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Pagination controls */}
        <div className="mt-3 flex items-center justify-between text-xs text-gray-700">
          <div>
            Showing {(start + 1)}–{Math.min(start + pageSize, rows.length)} of {rows.length}
          </div>
          <div className="space-x-2">
            <button
              className={`rounded border px-2 py-1 ${currentPage === 1 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}
              disabled={currentPage === 1}
              onClick={() => setPage(activeFile.id, currentPage - 1)}
            >
              Prev
            </button>
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <button
              className={`rounded border px-2 py-1 ${currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}
              disabled={currentPage === totalPages}
              onClick={() => setPage(activeFile.id, currentPage + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const SummaryCard: React.FC<{ label: string; value: number; prefix?: string }> = ({ label, value, prefix }) => (
  <div className="rounded-xl border bg-white p-4 shadow">
    <div className="text-xs text-gray-500">{label}</div>
    <div className="mt-1 text-lg font-semibold">{prefix}{Number(value || 0).toLocaleString()}</div>
  </div>
);
