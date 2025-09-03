import React, { useState } from 'react';
import { useToast } from '../../context/toastContext';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onDone?: () => void;
}

export const BulkImportModal: React.FC<Props> = ({ isOpen, onClose, onDone }) => {
  const toast = useToast();
  const [filePath, setFilePath] = useState('');
  const [mode, setMode] = useState<'append' | 'upsert'>('upsert');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<any>(null);

  if (!isOpen) return null;

  const chooseFile = async () => {
    const p = await (window as any).api?.openBulkEmployeesDialog();
    if (p) setFilePath(p);
  };

  const downloadTemplate = async () => {
    try {
      const r = await (window as any).api?.downloadEmployeesTemplate();
      if (r?.ok) toast?.success?.('Template Saved', `Saved to ${r.path}`);
    } catch (e: any) {
      toast?.error?.('Download Failed', String(e?.message || e));
    }
  };

  const runImport = async () => {
    try {
      if (!filePath) {
        toast?.error?.('No File', 'Please choose a .xlsx or .json file');
        return;
      }
      setBusy(true);
      setResult(null);
      const resp = await (window as any).api?.bulkImportEmployees(filePath, mode);
      setResult(resp);
      if (resp?.ok) {
        toast?.success?.('Import Complete', `Added ${resp.added}, updated ${resp.updated}, skipped ${resp.skipped}`);
        onDone && onDone();
      } else {
        toast?.error?.('Import Failed', String(resp?.message || 'Unknown error'));
      }
    } catch (e: any) {
      toast?.error?.('Import Failed', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="fixed inset-0 bg-black/50" onClick={onClose} />
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-lg rounded-lg bg-white p-5 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-lg font-semibold">Bulk Import Employees</div>
            <button className="rounded border px-2 py-1 text-sm" onClick={onClose}>Close</button>
          </div>
          <div className="space-y-3 text-sm">
            <div className="text-gray-700">Upload a .xlsx or .json file with columns: id, first_name, last_name, company, cert_number (optional).</div>
            <div className="flex items-center gap-2">
              <input className="w-full rounded border px-2 py-1" placeholder="Select file…" value={filePath} onChange={(e) => setFilePath(e.target.value)} />
              <button className="rounded border px-2 py-1" onClick={chooseFile}>Browse…</button>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-gray-700">Mode:</label>
              <select className="rounded border px-2 py-1" value={mode} onChange={(e) => setMode(e.target.value as any)}>
                <option value="upsert">Upsert (add or update by ID)</option>
                <option value="append">Append (skip existing IDs)</option>
              </select>
              <button className="ml-auto rounded border px-2 py-1" onClick={downloadTemplate}>Download Template</button>
            </div>
            <div className="pt-2">
              <button className={`rounded px-3 py-2 text-white ${busy ? 'bg-gray-400' : 'bg-gray-900 hover:bg-gray-800'}`} disabled={busy} onClick={runImport}>
                {busy ? 'Importing…' : 'Import'}
              </button>
            </div>
            {result && result.errors && result.errors.length > 0 && (
              <div className="mt-3 max-h-48 overflow-auto rounded border bg-red-50 p-2 text-xs text-red-800">
                <div className="font-semibold">Errors</div>
                <ul className="list-disc pl-5">
                  {result.errors.slice(0, 50).map((e: any, i: number) => (
                    <li key={i}>{`Row ${e.index}: ${e.reason}`}</li>
                  ))}
                  {result.errors.length > 50 && <li>…and more</li>}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

