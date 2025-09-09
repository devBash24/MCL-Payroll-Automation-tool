import React from 'react';
import { NavLink } from 'react-router-dom';
import logo from '../../assets/logo.png';


type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export const Sidebar: React.FC<SidebarProps> = ({ collapsed, onToggle }) => {
  const width = collapsed ? 'w-16' : 'w-56';

  return (
    <aside
      className={`${width} h-full border-r border-border bg-surface flex flex-col overflow-hidden`}
      aria-label="Sidebar"
    >
      {/* Brand / Header */}
      <div className="flex items-center px-3 pt-4 pb-2">
        <div className="flex items-center gap-3">
          <img
            src={logo}
            alt="Payroll Pro"
            className="h-9 w-9 rounded-xl object-contain bg-white shadow"
          />
          {!collapsed && (
            <div>
              <div className="text-base font-semibold leading-tight text-ink-900">Payroll Pro</div>
              <div className="text-xs text-ink-600">Automation Suite</div>
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="mt-3 flex-1 space-y-1 px-2">
        <SidebarItem
          collapsed={collapsed}
          label="Dashboard"
          description="Overview & Analytics"
          icon={<IconGrid />}
          to="/"
        />
        <SidebarItem
          collapsed={collapsed}
          label="Payroll"
          description="Process Files"
          icon={<IconDoc />}
          to="/payroll"
        />
        <SidebarItem
          collapsed={collapsed}
          label="Certificates"
          description="Manage Compliance"
          icon={<IconCertificate />}
          to="/certificates"
        />
        <SidebarItem
          collapsed={collapsed}
          label="Help"
          description="Support & FAQ"
          icon={<IconHelp />}
          to="/help"
        />
        <SidebarItem
          collapsed={collapsed}
          label="Settings"
          description="Configuration"
          icon={<IconSettings />}
          to="/settings"
        />
      </nav>

  {/* Footer version */}
      <div className="px-2 pb-3 pt-2">
        <div className={`rounded-md border border-border bg-surface text-center text-xs text-ink-600 ${collapsed ? 'py-1.5' : 'py-2'}`}>
          {!collapsed ? 'Version 2.0.1' : 'v2.0.1'}
        </div>
      </div>
    </aside>
  );
};

function SidebarItem({
  collapsed,
  label,
  description,
  icon,
  to,
}: {
  collapsed: boolean;
  label: string;
  description?: string;
  icon: React.ReactNode;
  to: string;
}) {
  const common = 'group block w-full text-left rounded-md overflow-hidden focus-visible:ring-0 focus:outline-none';
  return (
    <NavLink to={to} end className={({ isActive }) => `${common} ${isActive ? 'bg-brand-600 text-white' : 'hover:bg-brand-50 text-slate-800'} ${collapsed ? 'p-1.5' : 'px-3 py-2'}`}>
      {({ isActive }) => (
        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2'}`}>
          <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${isActive ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-800'}`}>
            <span>{icon}</span>
          </div>
          {!collapsed && (
            <div className="flex-1">
              <div className={`text-sm font-semibold ${isActive ? 'text-white' : 'text-ink-900'}`}>{label}</div>
              {description && (
                <div className={`text-xs ${isActive ? 'text-white/80' : 'text-ink-600'}`}>{description}</div>
              )}
            </div>
          )}
          {!collapsed && (
            <div className={`ml-auto ${isActive ? 'text-white' : 'text-slate-400'}`}>
              <span>›</span>
            </div>
          )}
        </div>
      )}
    </NavLink>
  );
}

/* Lightweight inline icons (no gradients) */
function IconGrid() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="3" width="7" height="7" rx="2"></rect>
      <rect x="14" y="3" width="7" height="7" rx="2"></rect>
      <rect x="14" y="14" width="7" height="7" rx="2"></rect>
      <rect x="3" y="14" width="7" height="7" rx="2"></rect>
    </svg>
  );
}

function IconDoc() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
      <path d="M14 2v6h6"></path>
      <path d="M16 13H8"></path>
      <path d="M16 17H8"></path>
      <path d="M10 9H8"></path>
    </svg>
  );
}

function IconCertificate() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 14v6l-3-2-3 2v-6"></path>
      <rect x="4" y="2" width="16" height="12" rx="2"></rect>
    </svg>
  );
}

function IconHelp() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 9a3 3 0 1 1 6 0c0 2-3 3-3 5"></path>
      <line x1="12" y1="17" x2="12" y2="17"></line>
      <circle cx="12" cy="12" r="10"></circle>
    </svg>
  );
}

function IconSettings() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="3"></circle>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09A1.65 1.65 0 0 0 11 3V3a2 2 0 1 1 4 0v.09c0 .66.39 1.26 1 1.51h.09a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09c.66 0 1.26.39 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.26.39-1.51 1z"></path>
    </svg>
  );
}
