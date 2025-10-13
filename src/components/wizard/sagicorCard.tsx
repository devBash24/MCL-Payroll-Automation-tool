import type { IPayrollFile,IPerFileState } from '../../types/types';
import { useToast } from '../../context/toastContext';


export const SagicorFileCard: React.FC<{ file: IPayrollFile; perFile: Record<string, IPerFileState>; setPerFile: React.Dispatch<React.SetStateAction<Record<string, IPerFileState>>>; setActiveErrors: React.Dispatch<React.SetStateAction<{ fileId: string; open: boolean } | null>> }> = ({ file, perFile, setPerFile, setActiveErrors }) => {
    const toast = useToast();

    const setFormPath = (id: string, formPath: string) =>
      setPerFile((prev) => ({ ...prev, [id]: { ...prev[id], formPath } }));
  
    const processFile = async (f: IPayrollFile) => {
      setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: true, error: undefined } }));
      try {
        const formPath = perFile[f.id]?.formPath;
        if (!formPath) {
          const errorMsg = 'Please choose a Sagicor form for this file';
          toast.error('Form Required', errorMsg);
          throw new Error(errorMsg);
        }
        const rows = f.rows || [];
        const resp = await (window as any).api?.processSagicorForms([formPath], rows);
        
        if (resp && resp.ok === false && resp.code === 'EXCEL_NOT_INSTALLED') {
          console.error('Excel is not installed:', resp.message);
          toast.error('Excel Not Installed', 'Microsoft Excel is required to process Sagicor forms. Please install Excel and try again.');
          setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], result: resp, processing: false, error: resp.message } }));
        } else if (resp && resp.ok === false) {
          console.error('Failed to process Sagicor:', resp.message);
          toast.error('Processing Failed', `${f.name}: ${resp.message || 'Unknown error occurred'}`);
          setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], result: resp, processing: false, error: resp.message } }));
        } else if (resp && resp.ok) {
          // Success!
          const errorCount = resp.errors?.length || 0;
          if (errorCount > 0) {
            toast.warning('Processing Complete with Errors', `${f.name}: Completed with ${errorCount} error(s). Click "View Results" to see details.`);
          } else {
            toast.success('Processing Complete', `${f.name}: Sagicor form processed successfully!`);
          }
          setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], result: resp, processing: false } }));
        }
      } catch (err: any) {
        const msg = String(err?.message || err);
        console.error('Failed to process Sagicor:', msg);
        
        // Only show toast if we haven't already shown one
        if (!msg.includes('Please choose a Sagicor form')) {
          toast.error('Processing Error', `${f.name}: ${msg}`);
        }
        
        setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: false, error: msg } }));
      }
    };
  
    const processFileLive = async (f: IPayrollFile) => {
      try {
        const formPath = perFile[f.id]?.formPath;
        if (!formPath) {
          const errorMsg = 'Please choose a Sagicor form for this file';
          toast.error('Form Required', errorMsg);
          throw new Error(errorMsg);
        }
        const rows = f.rows || [];
        const status = await (window as any).api?.getBackendStatus();
        if (!status?.host || !status?.port) {
          const errorMsg = 'Backend not ready';
          toast.error('Backend Not Ready', 'The backend server is not responding. Please wait a moment and try again.');
          throw new Error(errorMsg);
        }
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
            // Processing complete - show toast
            const errorCount = obj.errors?.length || 0;
            if (errorCount > 0) {
              toast.warning('Processing Complete with Errors', `${f.name}: Completed with ${errorCount} error(s). Click "View Results" to see details.`);
            } else {
              toast.success('Processing Complete', `${f.name}: Sagicor form processed successfully!`);
            }
            setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: false, result: { ok: obj.ok, summary: obj.summary, errors: obj.errors }, live: null } }));
          } else if (obj.event === 'error') {
            toast.error('Processing Error', `${f.name}: ${obj.message || 'Stream error'}`);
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
        const msg = String(err?.message || err);
        
        // Only show toast if we haven't already shown one
        if (!msg.includes('Please choose a Sagicor form') && !msg.includes('Backend not ready')) {
          toast.error('Processing Error', `${f.name}: ${msg}`);
        }
        
        setPerFile((prev) => ({ ...prev, [f.id]: { ...prev[f.id], processing: false, error: msg, live: null } }));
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
  
  