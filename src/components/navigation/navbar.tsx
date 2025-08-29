import React from 'react';

type Status = 'starting' | 'ready' | 'error';

type NavbarProps = {
  status: Status;
  attempts?: number;
  onRetry?: () => void;
  collapsed: boolean;
  onToggleSidebar: () => void;
};

export const Navbar: React.FC<NavbarProps> = ({ status, attempts, onRetry, collapsed, onToggleSidebar }) => {
  const { color, text } = statusToIndicator(status);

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
        <div className="relative flex items-center gap-2 text-sm">
          <span className="relative inline-flex h-2.5 w-2.5 items-center justify-center">
            {status !== 'error' && (
              <span className={`absolute inline-flex h-4 w-4 rounded-full opacity-60 ${status === 'starting' ? 'animate-ping ' + color : ''}`} />
            )}
            <span className={`relative inline-block h-2.5 w-2.5 rounded-full shadow ${color}`} />
          </span>
          <span className="text-gray-700">Backend: {text}</span>
          {status === 'starting' && typeof attempts === 'number' && (
            <span className="text-xs text-gray-500">· try {attempts + 1}</span>
          )}
          {status === 'error' && onRetry && (
            <button onClick={onRetry} className="ml-2 rounded bg-gray-900 px-2 py-0.5 text-xs text-white hover:bg-gray-800">
              Retry
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

function statusToIndicator(status: Status): { color: string; text: string } {
  switch (status) {
    case 'starting':
      return { color: 'bg-amber-500 animate-pulse', text: 'Starting' };
    case 'ready':
      return { color: 'bg-emerald-500', text: 'Ready' };
    case 'error':
      return { color: 'bg-rose-500', text: 'Error' };
    default:
      return { color: 'bg-gray-400', text: 'Unknown' };
  }
}
