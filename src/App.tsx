import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Sidebar } from './components/navigation/sidebar';
import { Navbar } from './components/navigation/navbar';
import { Content } from './components/layout/content';
import Dashboard from './views/dashboard';
import CertificatesView from './views/certificates';
import PayrollView from './views/payroll';
import { useState, useEffect, useRef } from 'react';
import { AppProvider } from './context/appContext';
import { ToastProvider } from './context/toastContext';

type Status = 'starting' | 'ready' | 'error';

export const App: React.FC = () => {
  const [status, setStatus] = useState<Status>('starting');
  const [message, setMessage] = useState<string>('');
  const [attempts, setAttempts] = useState<number>(0);
  const timerRef = useRef<number | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(false);

  const base = (window as any).env?.backendUrl || 'http://127.0.0.1:5000';

  const tryPing = async () => {
    try {
      const res = await fetch(`${base}/api/hello`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      setMessage(d.message);
      setStatus('ready');
      return true;
    } catch {
      return false;
    }
  };

  const startPreflight = () => {
    setStatus('starting');
    setAttempts(0);
    const start = Date.now();

    const tick = async () => {
      const ok = await tryPing();
      if (ok) return;
      const elapsed = Date.now() - start;
      setAttempts((n) => n + 1);
      if (elapsed > 120_000) {
        setStatus('error');
        return;
      }
      timerRef.current = window.setTimeout(tick, 800);
    };

    tick();
  };

  useEffect(() => {
    startPreflight();
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AppProvider>
      <ToastProvider>
        <HashRouter>
        <div className="h-full w-full font-sans">
          <div className="flex h-full w-full">
          <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)} />
          <div className="flex h-full min-w-0 flex-1 flex-col">
            <Navbar
              status={status}
              attempts={attempts}
              onRetry={startPreflight}
              collapsed={collapsed}
              onToggleSidebar={() => setCollapsed((v) => !v)}
            />
            <Content>
              {/* <h1 className="text-2xl font-semibold tracking-tight">Electron + React + Flask</h1>

              {status === 'starting' && (
                <div className="mt-4 flex items-center space-x-3 text-gray-700 animate-fade-in">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-800" />
                  <div>
                    <p>Starting backend…</p>
                    <p className="text-xs text-gray-500">Attempt {attempts + 1} · waiting for /api/hello</p>
                  </div>
                </div>
              )}

              {status === 'ready' && (
                <p className="mt-2 text-gray-700 animate-fade-in">Backend says: {message}</p>
              )}

              {status === 'error' && (
                <div className="mt-4 rounded border border-amber-300 bg-amber-50 p-3 text-amber-900 animate-fade-in">
                  <p className="font-medium">Couldn’t reach the backend.</p>
                  <ul className="mt-2 list-disc pl-5 text-sm">
                    <li>If packaged, the app starts it automatically—give it a moment.</li>
                    <li>Check antivirus and firewall on localhost:5000</li>
                    <li>Try again:</li>
                  </ul>
                  <button
                    onClick={startPreflight}
                    className="mt-3 rounded bg-gray-900 px-3 py-1.5 text-white hover:bg-gray-800 active:scale-[.98] transition"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="mt-6 rounded-xl border bg-white/80 p-4 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-white/60 animate-fade-in">
                <p className="text-sm text-gray-600">
                  Tailwind is configured. Try editing classes in <code>src/App.tsx</code>.
                </p>
              </div> */}

              <div className="mt-8">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/payroll" element={<PayrollView />} />
                  <Route path="/certificates" element={<CertificatesView />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </div>
            </Content>
          </div>
        </div>
        </div>
        </HashRouter>
      </ToastProvider>
    </AppProvider>
  );
};
