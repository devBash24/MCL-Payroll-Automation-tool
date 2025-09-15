import {useEffect,useState} from 'react'
import { usePayroll } from '../../context/payrollContext';
import { createPortal } from 'react-dom';
import type { IPerFileState } from '../../types/types';


export const ResultsModal: React.FC<{ activeErrors: { fileId: string; open: boolean } | null; setActiveErrors: React.Dispatch<React.SetStateAction<{ fileId: string; open: boolean } | null>>; perFile: Record<string, IPerFileState> }> = ({ activeErrors, setActiveErrors, perFile }) => {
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
  

