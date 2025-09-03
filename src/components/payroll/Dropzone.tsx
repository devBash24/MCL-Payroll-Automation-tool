import React, { useCallback, useState } from 'react';
import { usePayroll } from '../../context/payrollContext';
import { useToast } from '../../context/toastContext';

export const PayrollDropzone: React.FC = () => {
  const { files, addFiles, removeFile } = usePayroll();
  const toast = useToast();
  const [active, setActive] = useState(false);

  const handleAddPaths = useCallback((paths: string[] | undefined | null) => {
    if (!paths || !paths.length) return;
    const remaining = Math.max(0, 5 - files.length);
    const toAdd = Math.min(remaining, paths.length);
    if (toAdd <= 0) {
      toast?.warning?.('Limit Reached', 'You can add up to 5 files per run.');
      return;
    }
    addFiles(paths);
    toast?.success?.('Files Added', `Added ${toAdd} file${toAdd === 1 ? '' : 's'}.`);
    const skipped = paths.length - toAdd;
    if (skipped > 0) {
      toast?.warning?.('Some Files Skipped', `${skipped} file${skipped === 1 ? '' : 's'} skipped (limit 5).`);
    }
  }, [addFiles, files.length, toast]);

  const onDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setActive(false);
    try {
      // Electron drag files: we can’t rely on e.dataTransfer for security; open dialog instead
      const paths: string[] = await (window as any).api?.openFilesDialog?.();
      handleAddPaths(paths);
    } catch (err: any) {
      toast?.error?.('Add Files Failed', String(err?.message || err));
    }
  }, [handleAddPaths, toast]);

  const onClick = async () => {
    try {
      const paths: string[] = await (window as any).api?.openFilesDialog?.();
      handleAddPaths(paths);
    } catch (err: any) {
      toast?.error?.('Add Files Failed', String(err?.message || err));
    }
  };

  return (
    <>
    <div
      onDragOver={(e) => { e.preventDefault(); setActive(true); }}
      onDragLeave={() => setActive(false)}
      onDrop={onDrop}
      onClick={onClick}
      className={`cursor-pointer rounded-xl border-2 border-dashed px-4 py-8 text-center text-sm ${active ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:bg-gray-50'}`}
    >
      <div className="mx-auto max-w-md text-gray-600">
        <div className="mb-2 text-base font-semibold text-gray-900">Upload Payroll Files</div>
        <div>Drag and drop CSV/XLS/XLSX files here, or click to browse.</div>
        <div className="mt-2 text-xs text-gray-500">Maximum 5 files per run.</div>
      </div>
    </div>
    {/* Current selection chips */}
    {files.length > 0 && (
      <div className="mt-3 flex flex-wrap gap-2">
        {files.map((f) => (
          <div key={f.id} className="flex items-center gap-2 rounded-full border px-2 py-1 text-xs">
            <span className="truncate max-w-[160px]" title={f.name}>{f.name}</span>
            <span className={`rounded px-1 ${f.status === 'queued' ? 'bg-gray-100 text-gray-700' : f.status === 'processing' ? 'bg-amber-100 text-amber-800' : f.status === 'done' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{f.status}</span>
            <button className="text-gray-500 hover:text-red-600" onClick={(e) => { e.stopPropagation(); removeFile(f.id); }} aria-label="Remove file">×</button>
          </div>
        ))}
      </div>
    )}
    </>
  );
};

export default PayrollDropzone;
