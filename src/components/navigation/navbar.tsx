import React from 'react';

type NavbarProps = {
  collapsed: boolean;
  onToggleSidebar: () => void;
};

export const Navbar: React.FC<NavbarProps> = ({ collapsed, onToggleSidebar }) => {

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
        {/* Backend status is now handled by BackendStatus component */}
      </div>
    </header>
  );
};


