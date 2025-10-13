import React, { useState } from 'react';
import { useToast } from '../../context/toastContext';
import Modal from '../ui/Modal';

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
        const errorCount = resp.errors?.length || 0;
        if (errorCount > 0) {
          // Partial success - some rows had errors
          toast?.warning?.('Import Completed with Errors', 
            `Added ${resp.added}, updated ${resp.updated}, skipped ${resp.skipped}. ${errorCount} row(s) had errors - see below for details.`);
        } else {
          // Complete success
          toast?.success?.('Import Complete', 
            `Added ${resp.added}, updated ${resp.updated}, skipped ${resp.skipped}`);
        }
        // Only close modal if there are no errors to review
        if (errorCount === 0) {
          onDone && onDone();
        }
      } else {
        // Complete failure
        toast?.error?.('Import Failed', String(resp?.message || 'Unknown error'));
      }
    } catch (e: any) {
      toast?.error?.('Import Failed', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} title="Bulk Import Employees" onClose={onClose}>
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
          <button className={`rounded px-3 py-2 text-white ${busy ? 'bg-gray-400' : 'bg-brand-600 hover:bg-brand-700'}`} disabled={busy} onClick={runImport}>
            {busy ? 'Importing…' : 'Import'}
          </button>
        </div>
        {result && result.errors && result.errors.length > 0 && (
          <div className="mt-4 rounded-lg border-2 border-red-300 bg-red-50 p-4">
            <div className="flex items-center gap-2 mb-3">
              <svg className="h-5 w-5 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div className="font-semibold text-red-900 text-sm">
                {result.errors.length} Error{result.errors.length !== 1 ? 's' : ''} Found
              </div>
            </div>
            <div className="max-h-48 overflow-auto rounded bg-white border border-red-200 p-3">
              <ul className="space-y-2 text-xs text-red-800">
                {result.errors.slice(0, 50).map((e: any, i: number) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-red-500 flex-shrink-0">•</span>
                    <span><span className="font-medium">Row {e.index}:</span> {e.reason}</span>
                  </li>
                ))}
                {result.errors.length > 50 && (
                  <li className="text-red-600 font-medium pt-2 border-t border-red-200">
                    ...and {result.errors.length - 50} more errors
                  </li>
                )}
              </ul>
            </div>
            <div className="mt-3 text-xs text-red-700">
              Please fix these errors in your file and try importing again.
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
