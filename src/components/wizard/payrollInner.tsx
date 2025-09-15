import { Stepper } from "./Stepper";
import { useMemo,useCallback } from "react";
import {WizardFooter} from './WizardFooter'
import {ResultsTable} from './ResultsTable'
import type { IPayrollFile,IPerFileState } from '../../types/types';
import { usePayroll } from "../../context/payrollContext";
import { FileRow } from "./fileRow";
import { SagicorFileCard } from "./sagicorCard";


export const PayrollInner: React.FC<{ activeErrors: { fileId: string; open: boolean } | null; setActiveErrors: React.Dispatch<React.SetStateAction<{ fileId: string; open: boolean } | null>>; perFile: Record<string, IPerFileState>; setPerFile: React.Dispatch<React.SetStateAction<Record<string, IPerFileState>>> }> = ({ activeErrors, setActiveErrors, perFile, setPerFile }) => {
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
  

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">Wizard</h1>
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
                    <h2 className="text-lg font-semibold text-gray-900">Select Crystal Payroll Files</h2>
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
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Upload Crystal Payroll Files</h3>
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
  
  