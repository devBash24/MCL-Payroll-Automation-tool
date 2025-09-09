import React, { useMemo } from 'react';
import { usePayroll } from '../../context/payrollContext';
import { ProgressBar } from '../ui/ProgressBar';

const ParseSidebar: React.FC = () => {
  const { files } = usePayroll();
  const stats = useMemo(() => {
    const total = files.length;
    const done = files.filter((f) => f.status === 'done').length;
    const processing = files.filter((f) => f.status === 'processing').length;
    const queued = total - done - processing;
    return { total, done, processing, queued };
  }, [files]);

  if (!files.length) return null;

  return (
    <aside className="rounded-xl border bg-white p-3 shadow">
      <div className="mb-3 text-sm font-semibold">Progress</div>
      <div className="mb-4">
        <ProgressBar value={stats.done} max={stats.total} label={stats.processing ? 'Processing…' : stats.done === stats.total ? 'Completed' : 'Ready'} />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded border bg-slate-50 p-2">
          <div className="text-ink-600">Queued</div>
          <div className="mt-1 text-lg font-semibold text-ink-900">{stats.queued}</div>
        </div>
        <div className="rounded border bg-slate-50 p-2">
          <div className="text-ink-600">Processing</div>
          <div className="mt-1 text-lg font-semibold text-ink-900">{stats.processing}</div>
        </div>
        <div className="rounded border bg-slate-50 p-2">
          <div className="text-ink-600">Done</div>
          <div className="mt-1 text-lg font-semibold text-ink-900">{stats.done}</div>
        </div>
      </div>

      <div className="mt-4 rounded border bg-slate-50 p-2 text-xs text-ink-700">
        Tip: You can process files individually, then press Continue to review results without waiting for all files.
      </div>
    </aside>
  );
};

export default ParseSidebar;

