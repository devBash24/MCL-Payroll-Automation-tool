import React, { useEffect, useRef, useState } from 'react';
import { useAppContext } from '../../context/appContext';
import { useToast } from '../../context/toastContext';
import Modal from './Modal';

export const BackendStatus: React.FC = () => {
  const { backendReady } = useAppContext();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const warnedRef = useRef(false);
  const startRef = useRef<number | null>(null);
  const [logsOpen, setLogsOpen] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  // Track how long we've been waiting; warn after 20s.
  // Hooks must run unconditionally, so guard inside the effect.
  useEffect(() => {
    if (backendReady) return; // No timer when backend is ready
    if (startRef.current == null) startRef.current = Date.now();
    const id = window.setInterval(() => {
      const start = startRef.current || Date.now();
      const elapsed = Date.now() - start;
      if (!warnedRef.current && elapsed > 20000) {
        warnedRef.current = true;
        toast.warning('Backend slow to start', 'Still waiting for the backend to respond. You can retry.');
      }
    }, 2000);
    return () => window.clearInterval(id);
  }, [backendReady, toast]);

  const handleRetry = async () => {
    try {
      setBusy(true);
      const resp = await (window as any).api?.restartBackend();
      if (resp?.ok) {
        toast.info('Restarting backend', 'Attempting to restart the backend...');
        // Reset timer
        warnedRef.current = false;
        startRef.current = Date.now();
      } else {
        toast.error('Restart failed', String(resp?.error || 'Unknown error'));
      }
    } catch (e: any) {
      toast.error('Restart failed', String(e?.message || e));
    } finally {
      setBusy(false);
    }
  };

  const fetchLogs = async () => {
    try {
      const resp = await (window as any).api?.getBackendLogs();
      setLogs((resp?.lines || []) as string[]);
    } catch (e) {
      setLogs([`<failed to fetch logs: ${String((e as any)?.message || e)}>`]);
    }
  };

  if (backendReady) {
    return null; // Don't show anything when backend is ready
  }

  return (
    <div className="fixed top-4 right-4 z-50 bg-yellow-100 border border-yellow-400 text-yellow-800 px-4 py-2 rounded-lg shadow-lg">
      <div className="flex items-center space-x-3">
        <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
        <span className="text-sm font-medium">Starting backend...</span>
        <button
          onClick={handleRetry}
          disabled={busy}
          className={`ml-2 rounded border border-yellow-400 px-2 py-0.5 text-xs ${busy ? 'opacity-60 cursor-not-allowed' : 'hover:bg-yellow-50'}`}
        >
          {busy ? 'Retrying…' : 'Retry'}
        </button>
        <button
          onClick={async () => { await fetchLogs(); setLogsOpen(true); }}
          className="ml-1 rounded border border-yellow-400 px-2 py-0.5 text-xs hover:bg-yellow-50"
        >
          View Logs
        </button>
      </div>

      <Modal open={logsOpen} title="Backend Logs" onClose={() => setLogsOpen(false)}
        footer={<div className="flex items-center gap-2"><button className="rounded border px-3 py-1 text-sm hover:bg-gray-50" onClick={fetchLogs}>Refresh</button></div>}>
        <div className="rounded border bg-gray-50 p-2">
          <pre className="text-xs text-gray-800 whitespace-pre-wrap leading-relaxed">{logs.join('\n')}</pre>
        </div>
      </Modal>
    </div>
  );
};

export default BackendStatus;
