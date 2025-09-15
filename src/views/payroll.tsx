import React, { useMemo, useCallback, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { PayrollProvider, usePayroll } from '../context/payrollContext';
import { ResultsTable } from '../components/payroll/ResultsTable';
import { Stepper } from '../components/payroll/Stepper';
import { WizardFooter } from '../components/payroll/WizardFooter';
import type { IPayrollFile } from '../types/types';

interface PerFileState {
  formPath?: string;
  processing?: boolean;
  error?: string;
  result?: any;
  live?: {
    total: number;
    index: number;
  } | null;
}

const SagicorFileCard: React.FC<{ file: IPayrollFile; perFile: Record<string, PerFileState>; setPerFile: React.Dispatch<React.SetStateAction<Record<string, PerFileState>>>; setActiveErrors: React.Dispatch<React.SetStateAction<{ fileId: string; open: boolean } | null>> }> = ({ file, perFile, setPerFile, setActiveErrors }) => {

  const setFormPath = (id: string, formPath: string) =>
    setPerFile((prev) => ({ ...prev, [id]: { ...prev[id], formPath } }));

  const processFile = async (f: IPayrollFile) => {
    setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: true, error: undefined } }));
    try {
      const formPath = perFile[f.id]?.formPath;
      if (!formPath) throw new Error('Please choose a Sagicor form for this file');
      const rows = f.rows || [];
      const resp = await (window as any).api?.processSagicorForms([formPath], rows);
      if (resp && resp.ok === false && resp.code === 'EXCEL_NOT_INSTALLED') {
        console.error('Excel is not installed:', resp.message);
      } else if (resp && resp.ok === false) {
        console.error('Failed to process Sagicor:', resp.message);
      }
      setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], result: resp, processing: false } }));
    } catch (err: any) {
      const msg = String(err?.message || err);
      console.error('Failed to process Sagicor:', msg);
      setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: false, error: msg } }));
    }
  };

  const processFileLive = async (f: IPayrollFile) => {
    try {
      const formPath = perFile[f.id]?.formPath;
      if (!formPath) throw new Error('Please choose a Sagicor form for this file');
      const rows = f.rows || [];
      const status = await (window as any).api?.getBackendStatus();
      if (!status?.host || !status?.port) throw new Error('Backend not ready');
      const url = `http://${status.host}:${status.port}/api/process-sagicor/stream`;
      setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: true, live: { total: rows.length, index: 0 }, error: undefined } }));

      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ form_path: formPath, data: rows })
      });
      if (!resp.ok || !resp.body) {
        throw new Error(`Stream failed: ${resp.status}`);
      }
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      const handleEvent = (obj: any) => {
        if (!obj || typeof obj !== 'object') return;
        if (obj.event === 'row_start') {
          setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], live: { total: obj.total || (prev[f.id]?.live?.total || rows.length), index: obj.index || 0 } } }));
        } else if (obj.event === 'complete') {
          setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: false, result: { ok: obj.ok, summary: obj.summary, errors: obj.errors }, live: null } }));
        } else if (obj.event === 'error') {
          setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: false, error: String(obj.message || 'Stream error'), live: null } }));
        }
      };
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf('\n\n')) !== -1) {
          const chunk = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const jsonStr = line.slice(6);
              try { handleEvent(JSON.parse(jsonStr)); } catch { /* ignore */ }
            }
          }
        }
      }
    } catch (err: any) {
      setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: false, error: String(err?.message || err), live: null } }));
    }
  };

  const openFilePicker = async (fileId: string) => {
    const paths: string[] = await (window as any).api?.openSagicorFormsDialog();
    if (!paths || paths.length === 0) return;
    setFormPath(fileId, paths[0]);
  };

  const errorsForFile = (f: IPayrollFile) => perFile[f.id]?.result?.errors || perFile[f.id]?.result?.[1] || [];
  const st = perFile[file.id] || {};
  const errCount = Array.isArray(errorsForFile(file)) ? errorsForFile(file).length : 0;

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'processing':
        return {
          icon: '⚙️',
          color: 'bg-amber-100 text-amber-800',
          text: 'Processing'
        };
      case 'error':
        return {
          icon: '❌',
          color: 'bg-red-100 text-red-800',
          text: 'Error'
        };
      case 'completed':
        return {
          icon: '✅',
          color: 'bg-green-100 text-green-800',
          text: 'Completed'
        };
      default:
        return {
          icon: '📄',
          color: 'bg-gray-100 text-gray-700',
          text: 'Pending'
        };
    }
  };

  const statusConfig = getStatusConfig(
    st.processing ? 'processing' : 
    st.error ? 'error' : 
    st.result ? 'completed' : 'pending'
  );

  return (
    <div className="rounded-lg border bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="text-2xl">{statusConfig.icon}</div>
          <div>
            <h3 className="text-sm font-medium text-gray-900">{file.name}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusConfig.color}`}>
                {statusConfig.text}
              </span>
              <span className="text-xs text-gray-500">
                {file.rows?.length || 0} rows
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Form Selection */}
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">Sagicor Form Template</label>
        <div className="flex items-center gap-2">
          <input
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            placeholder="Select Sagicor form path..."
            value={st.formPath || ''}
            onChange={(e) => setFormPath(file.id, e.target.value)}
          />
          <button 
            onClick={() => openFilePicker(file.id)}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Browse...
          </button>
        </div>
      </div>

      {/* Progress */}
      {st.processing && st.live && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
            <span>Processing Progress</span>
            <span>{st.live.index || 0} / {st.live.total || 0}</span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div 
              className="h-full bg-blue-600 transition-all duration-300"
              style={{ width: `${Math.max(0, Math.min(100, Math.round((st.live.index || 0) * 100 / Math.max(1, st.live.total || 1))))}%` }}
            />
          </div>
        </div>
      )}

      {/* Error Display */}
      {st.error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <div className="text-sm text-red-700">{st.error}</div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => processFileLive(file)}
          disabled={st.processing || !st.formPath}
          className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Process
        </button>
        {st.result && (
          <button
            onClick={() => setActiveErrors({ fileId: file.id, open: true })}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            View Results ({errCount} errors)
          </button>
        )}
      </div>
    </div>
  );
};

const FileRow: React.FC<{ file: IPayrollFile }> = ({ file }) => {
  const { parseOne, removeFile } = usePayroll();
  
  const getStatusConfig = (status: IPayrollFile['status']) => {
    switch (status) {
      case 'queued':
        return {
          icon: '⏳',
          color: 'bg-gray-100 text-gray-700',
          text: 'Queued'
        };
      case 'processing':
        return {
          icon: '⚙️',
          color: 'bg-amber-100 text-amber-800',
          text: 'Processing'
        };
      case 'done':
        return {
          icon: '✅',
          color: 'bg-green-100 text-green-800',
          text: 'Completed'
        };
      case 'error':
        return {
          icon: '❌',
          color: 'bg-red-100 text-red-800',
          text: 'Error'
        };
      default:
        return {
          icon: '📄',
          color: 'bg-gray-100 text-gray-700',
          text: 'Unknown'
        };
    }
  };

  const statusConfig = getStatusConfig(file.status);

  return (
    <tr className="hover:bg-gray-50">
      {/* File Name */}
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <div className="text-lg mr-3">{statusConfig.icon}</div>
          <div className="text-sm font-medium text-gray-900 truncate max-w-xs" title={file.name}>
            {file.name}
          </div>
        </div>
      </td>

      {/* Status */}
      <td className="px-6 py-4 whitespace-nowrap">
        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${statusConfig.color}`}>
          {statusConfig.text}
        </span>
      </td>

      {/* Progress */}
      <td className="px-6 py-4 whitespace-nowrap">
        {file.status === 'processing' ? (
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-600 border-t-transparent mr-2"></div>
            <span className="text-sm text-gray-600">Processing...</span>
          </div>
        ) : file.status === 'done' ? (
          <div className="flex items-center">
            <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
              <div className="bg-green-600 h-2 rounded-full w-full"></div>
            </div>
            <span className="text-sm text-green-600 font-medium">100%</span>
          </div>
        ) : file.status === 'error' ? (
          <div className="flex items-center">
            <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
              <div className="bg-red-600 h-2 rounded-full w-full"></div>
            </div>
            <span className="text-sm text-red-600 font-medium">Failed</span>
          </div>
        ) : (
          <div className="flex items-center">
            <div className="w-full bg-gray-200 rounded-full h-2 mr-2">
              <div className="bg-gray-400 h-2 rounded-full w-0"></div>
            </div>
            <span className="text-sm text-gray-500">0%</span>
          </div>
        )}
      </td>

      {/* Rows */}
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
        {file.rows ? file.rows.length.toLocaleString() : '-'}
      </td>

      {/* Actions */}
      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
        <div className="flex items-center gap-2">
          {file.status === 'queued' && (
            <button
              onClick={() => parseOne(file.id)}
              className="text-blue-600 hover:text-blue-900 hover:underline"
            >
              Process
            </button>
          )}
          {file.status === 'error' && (
            <button
              onClick={() => parseOne(file.id)}
              className="text-orange-600 hover:text-orange-900 hover:underline"
            >
              Retry
            </button>
          )}
          <button
            onClick={() => removeFile(file.id)}
            className="text-red-600 hover:text-red-900 hover:underline"
          >
            Remove
          </button>
        </div>
      </td>
    </tr>
  );
};

const PayrollInner: React.FC<{ activeErrors: { fileId: string; open: boolean } | null; setActiveErrors: React.Dispatch<React.SetStateAction<{ fileId: string; open: boolean } | null>>; perFile: Record<string, PerFileState>; setPerFile: React.Dispatch<React.SetStateAction<Record<string, PerFileState>>> }> = ({ activeErrors, setActiveErrors, perFile, setPerFile }) => {
  const { step, files, nextStep, prevStep, parseAll, addFiles, removeFile, clearAll } = usePayroll();
  const canNext = useMemo(() => (step === 1 ? files.length > 0 : true), [step, files.length]);
  const anyParsed = useMemo(() => files.some((f) => f.status === 'done'), [files]);

  const handleAddPaths = useCallback((paths: string[] | undefined | null) => {
    if (!paths || !paths.length) return;
    const remaining = Math.max(0, 5 - files.length);
    const toAdd = Math.min(remaining, paths.length);
    if (toAdd <= 0) {
      // Could add toast notification here if needed
      return;
    }
    addFiles(paths);
    const skipped = paths.length - toAdd;
    // Could add toast notifications here if needed
  }, [addFiles, files.length]);

  const processFile = async (f: IPayrollFile) => {
    setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: true, error: undefined } }));
    try {
      const formPath = perFile[f.id]?.formPath;
      if (!formPath) throw new Error('Please choose a Sagicor form for this file');
      const rows = f.rows || [];
      const resp = await (window as any).api?.processSagicorForms([formPath], rows);
      if (resp && resp.ok === false && resp.code === 'EXCEL_NOT_INSTALLED') {
        console.error('Excel is not installed:', resp.message);
      } else if (resp && resp.ok === false) {
        console.error('Failed to process Sagicor:', resp.message);
      }
      setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], result: resp, processing: false } }));
    } catch (err: any) {
      const msg = String(err?.message || err);
      console.error('Failed to process Sagicor:', msg);
      setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: false, error: msg } }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Payroll</h1>
        <Stepper step={step} />
      </div>

      {/* Step 1: Select files */}
      {step === 1 && (
        <div className="space-y-6">
          {/* File Selection Section */}
          <div className="rounded-xl border bg-white shadow-sm">
            <div className="border-b bg-gray-50 px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Select Payroll Files</h2>
                  <p className="text-sm text-gray-600">Choose CSV, XLS, or XLSX files to process</p>
                </div>
                <div className="text-sm text-gray-500">
                  {files.length} / 5 files selected
                </div>
              </div>
            </div>

            <div className="p-6">
              {/* Enhanced Dropzone */}
              <div className="relative">
                <div
                  onDragOver={(e) => { e.preventDefault(); }}
                  onDragLeave={() => {}}
                  onDrop={async (e) => {
                    e.preventDefault();
                    try {
                      const paths: string[] = await (window as any).api?.openFilesDialog?.();
                      handleAddPaths(paths);
                    } catch (err: any) {
                      console.error('Failed to add files:', err);
                    }
                  }}
                  onClick={async () => {
                    try {
                      const paths: string[] = await (window as any).api?.openFilesDialog?.();
                      handleAddPaths(paths);
                    } catch (err: any) {
                      console.error('Failed to add files:', err);
                    }
                  }}
                  className="group cursor-pointer rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center transition-all duration-200 hover:border-blue-400 hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                  <div className="mx-auto max-w-md">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 group-hover:bg-blue-200 transition-colors">
                      <svg className="h-8 w-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Upload Payroll Files</h3>
                    <p className="text-sm text-gray-600 mb-3">
                      Drag and drop your files here, or click to browse
                    </p>
                    <div className="flex items-center justify-center gap-4 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                        CSV, XLS, XLSX
                      </span>
                      <span className="flex items-center gap-1">
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        Max 5 files
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Selected Files List */}
              {files.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Selected Files</h4>
                  <div className="space-y-2">
                    {files.map((file) => (
                      <div key={file.id} className="flex items-center justify-between rounded-lg border bg-white p-3 shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                            <svg className="h-4 w-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                            </svg>
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-900 truncate max-w-xs" title={file.name}>
                              {file.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              Ready to process
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFile(file.id);
                          }}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                          title="Remove file"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Instructions Section */}
          <div className="rounded-xl border bg-blue-50 p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100">
                <svg className="h-4 w-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-900 mb-1">File Requirements</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Supported formats: CSV, XLS, XLSX</li>
                  <li>• Maximum 5 files per processing run</li>
                  <li>• Files should contain payroll data with employee information</li>
                  <li>• Each file will be processed individually in the next step</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between rounded-xl border bg-white p-4 shadow-sm">
            <div className="text-sm text-gray-600">
              {files.length > 0 ? (
                <span className="flex items-center gap-2">
                  <svg className="h-4 w-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  {files.length} file{files.length === 1 ? '' : 's'} ready to process
                </span>
              ) : (
                <span>Select files to continue to the next step</span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={nextStep}
                disabled={!canNext}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue to Processing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Parse */}
      {step === 2 && (
        <div className="space-y-6">
          {/* Integrated Parse Status Table */}
          <div className="rounded-xl border bg-white shadow-sm">
            {/* Header with Progress Overview */}
            <div className="border-b bg-gray-50 px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">File Processing Status</h2>
                  <p className="text-sm text-gray-600">Review and process your selected payroll files</p>
                </div>
                <div className="flex items-center gap-4">
                  {/* Progress Stats */}
                  <div className="flex items-center gap-6 text-sm">
                    <div className="text-center">
                      <div className="text-lg font-semibold text-gray-900">{files.filter(f => f.status === 'done').length}</div>
                      <div className="text-gray-600">Completed</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-gray-900">{files.filter(f => f.status === 'processing').length}</div>
                      <div className="text-gray-600">Processing</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-gray-900">{files.filter(f => f.status === 'queued').length}</div>
                      <div className="text-gray-600">Queued</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-semibold text-gray-900">{files.filter(f => f.status === 'error').length}</div>
                      <div className="text-gray-600">Errors</div>
                    </div>
                  </div>
                  
                  {/* Overall Progress Bar */}
                  <div className="min-w-[200px]">
                    <div className="flex items-center justify-between text-sm text-gray-600 mb-1">
                      <span>Overall Progress</span>
                      <span>{Math.round((files.filter(f => f.status === 'done').length / files.length) * 100)}%</span>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-600 transition-all duration-300 ease-out"
                        style={{ width: `${(files.filter(f => f.status === 'done').length / files.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Parse All Button */}
                  <button
                    onClick={parseAll}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={files.every(f => f.status === 'processing' || f.status === 'done')}
                  >
                    {files.some(f => f.status === 'processing') ? 'Processing...' : 'Parse All Files'}
                  </button>
                </div>
              </div>
            </div>

            {/* Files Table */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">File</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rows</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {files.map((file) => (
                    <FileRow key={file.id} file={file} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between rounded-xl border bg-white p-4 shadow-sm">
            <div className="text-sm text-gray-600">
              {anyParsed ? (
                <span className="flex items-center gap-2">
                  <svg className="h-4 w-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Ready to continue - {files.filter(f => f.status === 'done').length} files processed
                </span>
              ) : (
                <span>Process files to continue to the next step</span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={prevStep}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Back
              </button>
              <button
                onClick={nextStep}
                disabled={!anyParsed}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue
              </button>
          </div>
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {step === 3 && (
        <div className="space-y-4">
          <ResultsTable />
          <WizardFooter onBack={prevStep} onNext={nextStep} />
        </div>
      )}

      {/* Step 4: Sagicor */}
      {step === 4 && (
        <div className="space-y-6">
          {/* Sagicor Processing Section */}
          <div className="rounded-xl border bg-white shadow-sm">
            <div className="border-b bg-gray-50 px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Sagicor Form Processing</h2>
                  <p className="text-sm text-gray-600">Generate Sagicor contribution forms for processed payroll data</p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={clearAll}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    Reset All
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6">
              {files.filter(f => f.status === 'done' && (f.rows?.length || 0) > 0).length === 0 ? (
                <div className="text-center py-12">
                  <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                    <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Processed Files Found</h3>
                  <p className="text-sm text-gray-600 mb-4">Please process payroll files in the previous step before generating Sagicor forms.</p>
                  <button
                    onClick={prevStep}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    Go Back to Processing
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {files.filter(f => f.status === 'done' && (f.rows?.length || 0) > 0).map((file) => (
                    <SagicorFileCard key={file.id} file={file} perFile={perFile} setPerFile={setPerFile} setActiveErrors={setActiveErrors} />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Instructions Section */}
          <div className="rounded-xl border bg-blue-50 p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100">
                <svg className="h-4 w-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm font-medium text-blue-900 mb-1">Sagicor Form Processing</h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Select a Sagicor form template for each processed file</li>
                  <li>• Use "Process" for standard processing or "Process (Live)" for real-time progress</li>
                  <li>• View results to see any errors or issues that occurred during processing</li>
                  <li>• Generated forms will be saved to your specified location</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between rounded-xl border bg-white p-4 shadow-sm">
            <div className="text-sm text-gray-600">
              {files.filter(f => f.status === 'done' && (f.rows?.length || 0) > 0).length > 0 ? (
                <span className="flex items-center gap-2">
                  <svg className="h-4 w-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Ready to generate Sagicor forms
                </span>
              ) : (
                <span>Process payroll files first to generate Sagicor forms</span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={prevStep}
                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Back to Results
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

const ResultsModal: React.FC<{ activeErrors: { fileId: string; open: boolean } | null; setActiveErrors: React.Dispatch<React.SetStateAction<{ fileId: string; open: boolean } | null>>; perFile: Record<string, PerFileState> }> = ({ activeErrors, setActiveErrors, perFile }) => {
  const { files } = usePayroll();

  if (!activeErrors) return null;

  const f = files.filter(f => f.status === 'done' && (f.rows?.length || 0) > 0).find((x) => x.id === activeErrors.fileId);
  const st = f ? perFile[f.id] : undefined;
  const errors = (f && (perFile[f.id]?.result?.errors || perFile[f.id]?.result?.[1] || [])) || [];

  // Pagination (max 5 items per page)
  const PAGE_SIZE = 5;
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(errors.length / PAGE_SIZE));
  const start = (page - 1) * PAGE_SIZE;
  const pagedErrors = errors.slice(start, start + PAGE_SIZE);

  // Reset or clamp page when file/errors change
  useEffect(() => {
    setPage(1);
  }, [activeErrors?.fileId]);
  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [errors.length, totalPages]);

  return createPortal(
    <div className="fixed inset-0 z-[9999] overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="fixed inset-0 bg-black bg-opacity-50 transition-opacity" onClick={() => setActiveErrors(null)}></div>
        <div className="relative bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[95vh] overflow-hidden transform transition-all">
          {/* Modal Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white bg-opacity-20">
                  <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-white">Processing Results</h3>
                  <p className="text-blue-100 text-sm">
                    {f ? f.name : 'Unknown File'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveErrors(null)}
                className="text-white hover:text-blue-200 transition-colors p-2 hover:bg-white hover:bg-opacity-10 rounded-lg"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Modal Content */}
          <div className="p-6 overflow-auto max-h-[70vh]">
            {!st?.result ? (
              <div className="text-center py-12">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                  <svg className="h-8 w-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h4 className="text-lg font-medium text-gray-900 mb-2">No Results Yet</h4>
                <p className="text-sm text-gray-600">Processing results will appear here once the file has been processed.</p>
              </div>
            ) : !errors.length ? (
              <div className="text-center py-12">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                  <svg className="h-8 w-8 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <h4 className="text-lg font-medium text-gray-900 mb-2">Processing Successful!</h4>
                <p className="text-sm text-gray-600 mb-4">No errors were found during Sagicor form generation.</p>
                <div className="inline-flex items-center px-4 py-2 rounded-full bg-green-100 text-green-800 text-sm font-medium">
                  <svg className="h-4 w-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  All records processed successfully
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Summary Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                    <div className="flex items-center">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                        <svg className="h-4 w-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-blue-900">Total Records</p>
                        <p className="text-lg font-semibold text-blue-600">{f?.rows?.length || 0}</p>
                      </div>
                    </div>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                    <div className="flex items-center">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100">
                        <svg className="h-4 w-4 text-red-600" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-red-900">Errors Found</p>
                        <p className="text-lg font-semibold text-red-600">{errors.length}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Errors Table */}
                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                    <h4 className="text-sm font-medium text-gray-900 flex items-center">
                      <svg className="h-4 w-4 text-red-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                      Error Details ({errors.length} errors)
                    </h4>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employee</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Certificate</th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Salary</th>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Error</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {pagedErrors.map((e: any, idx: number) => (
                          <tr key={idx} className="hover:bg-gray-50 transition-colors">
                            <td className="px-4 py-3">
                              <div>
                                <div className="text-sm font-medium text-gray-900">{e.id || 'N/A'}</div>
                                <div className="text-sm text-gray-500">{`${e.first_name || ''} ${e.last_name || ''}`.trim() || 'Unknown'}</div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                {e.cert_number || 'N/A'}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right text-sm text-gray-900">
                              {typeof e.salary === 'number' ? `$${e.salary.toLocaleString()}` : 'N/A'}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex items-center">
                                <div className="flex-shrink-0 h-2 w-2 bg-red-400 rounded-full mr-2"></div>
                                <span className="text-sm text-red-600 font-medium">
                                  {e.error || e.reason || e.type || 'Unknown Error'}
                                </span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {/* Pagination Controls */}
                  {errors.length > PAGE_SIZE && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 text-sm">
                      <div className="text-gray-600">
                        Showing {start + 1}–{Math.min(start + PAGE_SIZE, errors.length)} of {errors.length}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          className="rounded border border-gray-300 bg-white px-3 py-1.5 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          disabled={page <= 1}
                        >
                          Prev
                        </button>
                        <span className="text-gray-700">Page {page} of {totalPages}</span>
                        <button
                          className="rounded border border-gray-300 bg-white px-3 py-1.5 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          disabled={page >= totalPages}
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer */}
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                {errors.length > 0 ? `${errors.length} errors found` : 'No errors found'}
              </div>
              <button
                onClick={() => setActiveErrors(null)}
                className="rounded-lg bg-gray-600 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    typeof document !== 'undefined' ? document.body : ({} as any)
  );
};

const PayrollView: React.FC = () => {
  const [activeErrors, setActiveErrors] = useState<{ fileId: string; open: boolean } | null>(null);
  const [perFile, setPerFile] = useState<Record<string, PerFileState>>({});

  return (
    <PayrollProvider>
      <PayrollInner activeErrors={activeErrors} setActiveErrors={setActiveErrors} perFile={perFile} setPerFile={setPerFile} />
      <ResultsModal activeErrors={activeErrors} setActiveErrors={setActiveErrors} perFile={perFile} />
    </PayrollProvider>
  );
};

export default PayrollView;
