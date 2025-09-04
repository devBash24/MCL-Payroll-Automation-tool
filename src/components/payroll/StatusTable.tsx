import React, { useMemo } from 'react';
import { usePayroll } from '../../context/payrollContext';
import type { IPayrollFile } from '../../types/types';
import { ProgressBar } from '../ui/ProgressBar';

const StatusPill: React.FC<{ status: IPayrollFile['status'] }> = ({ status }) => {
  const map: Record<string, string> = {
    queued: 'bg-gray-100 text-gray-700',
    processing: 'bg-amber-100 text-amber-800',
    done: 'bg-emerald-100 text-emerald-800',
    error: 'bg-red-100 text-red-800',
  };
  return <span className={`px-2 py-0.5 rounded-full text-xs ${map[status]}`}>{status}</span>;
};

export const StatusTable: React.FC = () => {
  const { files, removeFile, parseOne, parseAll } = usePayroll();

  if (!files.length) return null;

  const total = files.length;
  const done = files.filter((f) => f.status === 'done').length;
  const processing = files.filter((f) => f.status === 'processing').length > 0;
  const label = processing ? 'Processing files…' : done === total ? 'Completed' : 'Ready';

  return (
    <div className="rounded-xl border bg-white p-3 shadow">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm font-semibold">Parse Status</div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:block min-w-[180px]">
            <ProgressBar value={done} max={total} label={label} />
          </div>
          <button
            className="rounded bg-brand-600 px-3 py-1.5 text-white text-sm hover:bg-brand-700"
            onClick={parseAll}
          >
            {processing ? 'Processing…' : 'Parse Files'}
          </button>
        </div>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-600">
            <th className="py-2">File</th>
            <th className="py-2">Status</th>
            <th className="py-2">Action</th>
          </tr>
        </thead>
        <tbody>
          {files.map((f) => (
            <tr key={f.id} className="border-t">
              <td className="py-2 pr-4">{f.name}</td>
              <td className="py-2 pr-4"><StatusPill status={f.status} /></td>
              <td className="py-2 space-x-3">
                <button className="text-blue-600 hover:underline" onClick={() => parseOne(f.id)}>
                  Process
                </button>
                <button className="text-red-600 hover:underline" onClick={() => removeFile(f.id)}>
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
