import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

type Faq = { q: string; a: React.ReactNode };

const HelpCard: React.FC<{ title: string; desc?: string; icon?: React.ReactNode; to?: string; onClick?: () => void; tone?: 'primary' | 'neutral' }>
  = ({ title, desc, icon, to, onClick, tone = 'neutral' }) => {
  const base = (
    <div className={`group relative rounded-xl border ${tone === 'primary' ? 'border-blue-200 bg-blue-50/50' : 'border-gray-200 bg-white'} p-4 hover:shadow-md transition-shadow`}> 
      <div className="flex items-start gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tone === 'primary' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
          {icon}
        </div>
        <div>
          <div className="text-sm font-semibold text-gray-900">{title}</div>
          {desc && <div className="mt-1 text-xs text-gray-600 leading-snug">{desc}</div>}
        </div>
      </div>
      <div className="pointer-events-none absolute right-3 top-3 text-gray-300 group-hover:text-gray-400">→</div>
    </div>
  );
  if (to) return <Link to={to}>{base}</Link>;
  return <button onClick={onClick} className="w-full text-left">{base}</button>;
};

const FaqItem: React.FC<{ item: Faq }>= ({ item }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-gray-200 bg-white">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-start justify-between px-4 py-3"> 
        <span className="text-sm font-medium text-gray-900 text-left pr-6">{item.q}</span>
        <span className="text-gray-400">{open ? '−' : '+'}</span>
      </button>
      {open && (
        <div className="px-4 pb-4 text-sm text-gray-700">
          {item.a}
        </div>
      )}
    </div>
  );
};

const HelpView: React.FC = () => {
  const [query, setQuery] = useState('');

  const faqs = useMemo<Faq[]>(() => ([
    { q: 'How do I process payroll files?', a: (
      <>
        Go to <Link to="/payroll" className="text-blue-600 underline">Payroll</Link>, add your files, parse them, then use the Sagicor section to generate forms per file.
      </>
    ) },
    { q: 'What Sagicor form do I need?', a: 'An Excel workbook template with the expected column headers (including Cert #). Keep the header row intact.' },
    { q: 'Why is an employee missing a certificate?', a: 'Certificates must be unique and correctly formatted (V120-xxxxx or V120-xxxxx-). Add or correct them in Certificates.' },
    { q: 'The app says Excel is not installed', a: 'Install Microsoft Excel on this machine. The Sagicor generation step relies on Excel automation.' },
    { q: 'How do I import employees in bulk?', a: 'Open Certificates and use Bulk Import. A template is available and supports XLS/XLSX with id, first_name, last_name, company, cert_number.' },
    { q: 'My .xlsx says “file is not a zip”', a: 'It is likely a CSV renamed to .xlsx. Save it as a real XLSX in Excel (or keep it as CSV) and try again.' },
  ]), []);

  const filteredFaqs = useMemo(() => {
    if (!query.trim()) return faqs;
    const q = query.toLowerCase();
    return faqs.filter(f => f.q.toLowerCase().includes(q) || String(f.a).toLowerCase().includes(q));
  }, [faqs, query]);

  const copyDiagnostics = async () => {
    try {
      const status = await (window as any).api?.getBackendStatus?.();
      const info = JSON.stringify({ status }, null, 2);
      await navigator.clipboard.writeText(info);
      alert('Diagnostics copied to clipboard');
    } catch {
      alert('Could not copy diagnostics');
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Help & Support</h1>
            <p className="mt-1 text-sm text-blue-100">Find answers, quick actions, and tips to work faster.</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="relative">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search FAQs, steps, or keywords..."
              className="w-full rounded-lg border-0 bg-white/10 px-4 py-2 text-sm text-white placeholder-blue-100 outline-none ring-1 ring-white/20 focus:ring-2 focus:ring-white"
            />
            <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-blue-100 text-sm">⌘K</div>
          </div>
        </div>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <HelpCard
          tone="primary"
          title="Process Payroll"
          desc="Add files, parse, and generate Sagicor forms."
          to="/payroll"
          icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6M4 7h16M4 17h16"/></svg>}
        />
        <HelpCard
          title="Manage Certificates"
          desc="Add, import, and validate employee certificates."
          to="/certificates"
          icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6l4 2M4 7a2 2 0 012-2h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V7z"/></svg>}
        />
        <HelpCard
          title="App Settings"
          desc="Configure defaults and reset data safely."
          to="/settings"
          icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 4a1 1 0 012 0v1.06a8.001 8.001 0 014.472 2.468l.75-.433a1 1 0 111 1.732l-.75.433a8.003 8.003 0 010 4.122l.75.433a1 1 0 11-1 1.732l-.75-.433A8.001 8.001 0 0113 18.94V20a1 1 0 11-2 0v-1.06a8.001 8.001 0 01-4.472-2.468l-.75.433a1 1 0 11-1-1.732l.75-.433a8.003 8.003 0 010-4.122l-.75-.433a1 1 0 111-1.732l.75.433A8.001 8.001 0 0111 5.06V4z"/></svg>}
        />
        <HelpCard
          title="Copy Diagnostics"
          desc="Copy backend status for support."
          onClick={copyDiagnostics}
          icon={<svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V7a2 2 0 012-2h7a2 2 0 012 2v2m1 11H10a2 2 0 01-2-2v-7a2 2 0 012-2h7a2 2 0 012 2v7a2 2 0 01-2 2z"/></svg>}
        />
      </div>

      {/* Getting started + Tips */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-gray-900">Getting Started</h2>
            <ol className="mt-3 space-y-3">
              <li className="flex items-start gap-3">
                <div className="mt-1 h-6 w-6 flex items-center justify-center rounded-full bg-blue-50 text-blue-600 text-xs font-bold">1</div>
                <div>
                  <div className="text-sm font-medium text-gray-900">Add payroll files</div>
                  <div className="text-xs text-gray-600">CSV/XLS/XLSX from your local drive (network shares can be slow/locked).</div>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="mt-1 h-6 w-6 flex items-center justify-center rounded-full bg-blue-50 text-blue-600 text-xs font-bold">2</div>
                <div>
                  <div className="text-sm font-medium text-gray-900">Parse and review</div>
                  <div className="text-xs text-gray-600">Run parsing, check statuses, and correct any file-specific errors.</div>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="mt-1 h-6 w-6 flex items-center justify-center rounded-full bg-blue-50 text-blue-600 text-xs font-bold">3</div>
                <div>
                  <div className="text-sm font-medium text-gray-900">Generate Sagicor forms</div>
                  <div className="text-xs text-gray-600">Select your Sagicor Excel template and press Process to generate.</div>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="mt-1 h-6 w-6 flex items-center justify-center rounded-full bg-blue-50 text-blue-600 text-xs font-bold">4</div>
                <div>
                  <div className="text-sm font-medium text-gray-900">Fix any errors</div>
                  <div className="text-xs text-gray-600">Open the results to view and resolve missing certificates or mismatches.</div>
                </div>
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 text-amber-600">
                <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.72-1.36 3.485 0l5.58 9.93c.75 1.335-.213 2.971-1.742 2.971H4.42c-1.53 0-2.493-1.636-1.743-2.971l5.58-9.93zM11 13a1 1 0 10-2 0 1 1 0 002 0zm-1-2a1 1 0 01-1-1V7a1 1 0 112 0v3a1 1 0 01-1 1z" clipRule="evenodd"/></svg>
              </div>
              <div>
                <div className="text-sm font-semibold text-amber-900">Tips</div>
                <ul className="mt-1 list-disc pl-5 text-xs text-amber-900 space-y-1">
                  <li>Close the Sagicor template in Excel before processing to avoid file locks.</li>
                  <li>Certificate format must match exactly: V120-xxxxx or V120-xxxxx- (dashes matter).</li>
                  <li>Keep the app maximized for the best experience in smaller displays.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Support card */}
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-gray-900">Need Help?</h2>
            <p className="mt-1 text-xs text-gray-600">If something isn’t working, try restarting the backend or copy diagnostics for support.</p>
            <div className="mt-3 flex items-center gap-2">
              <Link to="/settings" className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">Open Settings</Link>
              <button onClick={copyDiagnostics} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700">Copy Diagnostics</button>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <h2 className="text-sm font-semibold text-gray-900">Keyboard Shortcuts</h2>
            <ul className="mt-2 text-xs text-gray-700 space-y-1">
              <li><span className="font-medium text-gray-900">Enter:</span> Continue in wizard steps</li>
              <li><span className="font-medium text-gray-900">Esc:</span> Close dialogs</li>
            </ul>
          </div>
        </div>
      </div>

      {/* FAQs */}
      <div className="rounded-xl border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-900">Frequently Asked Questions</h2>
          <div className="text-xs text-gray-500">{filteredFaqs.length} result{filteredFaqs.length === 1 ? '' : 's'}</div>
        </div>
        <div className="mt-3 space-y-2">
          {filteredFaqs.map((f, i) => (
            <FaqItem key={i} item={f} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default HelpView;
