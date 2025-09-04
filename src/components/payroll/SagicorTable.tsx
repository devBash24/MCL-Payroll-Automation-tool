import React, { useMemo, useState } from 'react';
import { usePayroll } from '../../context/payrollContext';
import type { IPayrollFile, IPayrollRow } from '../../types/types';
import { Modal } from '../ui/Modal';
import { useToast } from '../../context/toastContext';

interface PerFileState {
  formPath?: string;
  processing?: boolean;
  error?: string;
  result?: any; // summary + errors from backend
}

export const SagicorTable: React.FC = () => {
  const { files, clearAll } = usePayroll();
  const doneFiles = files.filter((f) => f.status === 'done' && (f.rows?.length || 0) > 0);

  const [perFile, setPerFile] = useState<Record<string, PerFileState>>({});
  const [activeErrors, setActiveErrors] = useState<{ fileId: string; open: boolean } | null>(null);
  const { error: showError, warning: showWarning, info: showInfo } = useToast();

  const setFormPath = (id: string, formPath: string) =>
    setPerFile((prev) => ({ ...prev, [id]: { ...prev[id], formPath } }));

  const processFile = async (f: IPayrollFile) => {
    setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: true, error: undefined } }));
    try {
      const formPath = perFile[f.id]?.formPath;
      if (!formPath) throw new Error('Please choose a Sagicor form for this file');
      const rows = f.rows || [];
      const resp = await (window as any).api?.processSagicorForms([formPath], rows);
      // Handle special Excel-not-installed case
      if (resp && resp.ok === false && resp.code === 'EXCEL_NOT_INSTALLED') {
        showError('Excel is not installed', resp.message || 'Microsoft Excel is required to process Sagicor forms.');
      } else if (resp && resp.ok === false) {
        showError('Failed to process Sagicor', resp.message || 'An error occurred while processing the form.');
      }
      setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], result: resp, processing: false } }));
    } catch (err: any) {
      const msg = String(err?.message || err);
      showError('Failed to process Sagicor', msg);
      setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: false, error: msg } }));
    }
  };

  const openFilePicker = async (fileId: string) => {
    const paths: string[] = await (window as any).api?.openSagicorFormsDialog();
    if (!paths || paths.length === 0) return;
    setFormPath(fileId, paths[0]);
  };

  const errorsForFile = (f: IPayrollFile) => perFile[f.id]?.result?.errors || perFile[f.id]?.result?.[1] || [];

  if (!doneFiles.length) return (
    <div className="rounded border bg-white p-4 text-sm text-gray-700">No parsed files found. Please parse files first.</div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-700">Select a Sagicor form per file, then process.</div>
        <div className="flex items-center gap-2">
          <button
            className="rounded border px-3 py-1.5 text-sm"
            onClick={async () => {
              // Process all sequentially
              for (const f of doneFiles) {
                if (!perFile[f.id]?.formPath) continue;
                await processFile(f);
              }
              setActiveErrors(null);
            }}
          >
            Process All
          </button>
          <button className="rounded border px-3 py-1.5 text-sm" onClick={clearAll}>Reset</button>
        </div>
      </div>
      <div className="rounded-xl border bg-white p-3 shadow">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-600">
              <th className="py-2">File</th>
              <th className="py-2">Rows</th>
              <th className="py-2">Form</th>
              <th className="py-2">Status</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {doneFiles.map((f) => {
              const st = perFile[f.id] || {};
              const errCount = Array.isArray(errorsForFile(f)) ? errorsForFile(f).length : 0;
              return (
                <tr key={f.id} className="border-t align-top">
                  <td className="py-2 pr-4">{f.name}</td>
                  <td className="py-2 pr-4">{f.rows?.length || 0}</td>
                  <td className="py-2 pr-4">
                    <div className="flex items-center gap-2">
                      <input
                        className="w-[320px] truncate rounded border px-2 py-1"
                        placeholder="Select Sagicor form path…"
                        value={st.formPath || ''}
                        onChange={(e) => setFormPath(f.id, e.target.value)}
                      />
                      <button className="rounded border px-2 py-1 text-sm" onClick={() => openFilePicker(f.id)}>Browse…</button>
                    </div>
                  </td>
                  <td className="py-2 pr-4 text-sm">
                    {st.processing ? (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">Processing…</span>
                    ) : st.error ? (
                      <span className="rounded bg-red-100 px-2 py-0.5 text-red-800" title={st.error}>Error</span>
                    ) : st.result ? (
                      errCount > 0 ? (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">{errCount} error(s)</span>
                      ) : (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800">No errors</span>
                      )
                    ) : (
                      <span className="text-gray-500">Pending</span>
                    )}
                  </td>
                  <td className="py-2 space-x-2">
                    <button className="rounded bg-brand-600 px-3 py-1.5 text-white text-sm hover:bg-brand-700" onClick={() => processFile(f)} disabled={st.processing || !st.formPath}>
                      Process
                    </button>
                    <button className="rounded border px-3 py-1.5 text-sm" onClick={() => setActiveErrors({ fileId: f.id, open: true })} disabled={!st.result}>
                      View Results
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Errors modal */}
      <Modal
        isOpen={!!activeErrors?.open}
        title="Processing Results"
        size="xl"
        onClose={() => setActiveErrors(null)}
      >
        {activeErrors && (() => {
          const f = doneFiles.find((x) => x.id === activeErrors.fileId);
          const st = f ? perFile[f.id] : undefined;
          const errors = (f && errorsForFile(f)) || [];
          if (!st?.result) {
            return <div className="text-sm text-gray-700">No results yet.</div>;
          }
          if (!errors.length) {
            return <div className="rounded border bg-emerald-50 p-3 text-sm text-emerald-800">No errors were found for this file.</div>;
          }
          return (
            <div className="overflow-auto">
              <table className="min-w-full text-xs">
                <thead className="text-gray-600">
                  <tr>
                    <th className="py-2 px-2 text-left">ID</th>
                    <th className="py-2 px-2 text-left">Name</th>
                    <th className="py-2 px-2 text-left">Cert</th>
                    <th className="py-2 px-2 text-right">Salary</th>
                    <th className="py-2 px-2 text-left">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {errors.map((e: any, idx: number) => (
                    <tr key={idx} className="border-t">
                      <td className="py-1 px-2">{e.id || ''}</td>
                      <td className="py-1 px-2">{`${e.first_name || ''} ${e.last_name || ''}`.trim()}</td>
                      <td className="py-1 px-2">{e.cert_number || ''}</td>
                      <td className="py-1 px-2 text-right">{typeof e.salary === 'number' ? e.salary.toLocaleString() : ''}</td>
                      <td className="py-1 px-2 text-xs">{e.error || e.reason || e.type || 'Unknown'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
