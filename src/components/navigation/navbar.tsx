import React, { useState } from 'react';
import { useToast } from '../../context/toastContext';

type NavbarProps = {
  collapsed: boolean;
  onToggleSidebar: () => void;
};

export const Navbar: React.FC<NavbarProps> = ({ collapsed, onToggleSidebar }) => {
  const toast = useToast();
  const [restarting, setRestarting] = useState(false);

  const handleRestart = async () => {
    try {
      setRestarting(true);
      const resp = await (window as any).api?.restartBackend();
      if (resp?.ok) {
        toast?.info?.('Restarting backend', 'Attempting to restart the backend...');
      } else {
        toast?.error?.('Restart failed', String(resp?.error || 'Unknown error'));
      }
    } catch (e: any) {
      toast?.error?.('Restart failed', String(e?.message || e));
    } finally {
      setRestarting(false);
    }
  };

  return (
    <header className="flex h-14 items-center justify-between border-b bg-white/70 px-3 backdrop-blur supports-[backdrop-filter]:bg-white/60 shadow-sm">
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleSidebar}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-gray-100 active:scale-[.98] transition"
        >
          <div className="space-y-1.5">
            <span className="block h-0.5 w-5 bg-gray-800" />
            <span className="block h-0.5 w-5 bg-gray-800" />
            <span className="block h-0.5 w-5 bg-gray-800" />
          </div>
        </button>

        <span className="text-sm font-semibold">Payroll Tool</span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handleRestart}
          disabled={restarting}
          className={`rounded border px-2 py-1 text-xs ${restarting ? 'opacity-60 cursor-not-allowed' : 'hover:bg-gray-50'}`}
          title="Restart backend"
        >
          {restarting ? 'Restarting…' : 'Restart Backend'}
        </button>
      </div>
    </header>
  );
};


