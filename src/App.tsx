import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar } from './components/navigation/sidebar';
import { Navbar } from './components/navigation/navbar';
import { Content } from './components/layout/content';
import Dashboard from './views/dashboard';
import CertificatesView from './views/certificates';
import SettingsView from './views/settings';
import HelpView from './views/help';
import PayrollView from './views/payroll';
import { useState } from 'react';
import { AppProvider } from './context/appContext';
import { ToastProvider } from './context/toastContext';
import BackendStatus from './components/ui/BackendStatus';
import ErrorBoundary from './components/ui/ErrorBoundary';
import { useAppContext } from './context/appContext';
import Splash from './components/ui/Splash';

const AppInner: React.FC = () => {
  const [collapsed, setCollapsed] = useState<boolean>(false);
  const { backendReady } = useAppContext();
  // Show full-screen splash until backend is reachable
  if (!backendReady) {
    return <Splash />;
  }
  return (
    <HashRouter>
      <ErrorBoundary>
        <div className="h-full w-full font-sans">
          {/* Optionally keep BackendStatus hidden when splash is shown */}
          <BackendStatus />
          <div className="flex h-full w-full">
            <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
            <div className="flex h-full min-w-0 flex-1 flex-col">
              <Navbar
                collapsed={collapsed}
                onToggleSidebar={() => setCollapsed((v) => !v)}
              />
              <Content>
                <div className="mt-8">
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/payroll" element={<PayrollView />} />
                    <Route path="/certificates" element={<CertificatesView />} />
                    <Route path="/settings" element={<SettingsView />} />
                    <Route path="/help" element={<HelpView />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </div>
              </Content>
            </div>
          </div>
        </div>
      </ErrorBoundary>
    </HashRouter>
  );
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <ToastProvider>
        <AppInner />
      </ToastProvider>
    </AppProvider>
  );
};
