import React, { useEffect, useState } from 'react';
import { useAppContext } from '../context/appContext';
import { useToast } from '../context/toastContext';

const SettingsView: React.FC = () => {
  const { settings, refreshAppData } = useAppContext();
  const toast = useToast();

  const [employeePath, setEmployeePath] = useState('');
  const [logsPath, setLogsPath] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setEmployeePath(settings.employee_data_path || '');
      setLogsPath(settings.logs_path || '');
    }
  }, [settings]);

  if (!settings) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        </div>
        <div className="rounded-2xl border bg-white/80 p-4 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/60">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-gray-800" />
          <p className="mt-2 text-sm text-gray-600">Loading settings from AppContext...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border bg-white/80 p-5 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/60">
          <h2 className="text-lg font-semibold text-gray-900">Paths</h2>
          <div className="mt-4 space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700">Employee Data Path (.json)</label>
              <div className="mt-1 flex gap-2">
                <input
                  className="flex-1 rounded-lg border px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  value={employeePath}
                  onChange={(e) => setEmployeePath(e.target.value)}
                />
                <button
                  className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                  onClick={async () => {
                    const p: string = await (window as any).api?.openEmployeeDataFileDialog();
                    if (p) setEmployeePath(p);
                  }}
                >Browse</button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Logs Path (.txt/.log)</label>
              <div className="mt-1 flex gap-2">
                <input
                  className="flex-1 rounded-lg border px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  value={logsPath}
                  onChange={(e) => setLogsPath(e.target.value)}
                />
                <button
                  className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                  onClick={async () => {
                    const p: string = await (window as any).api?.openLogsFileDialog();
                    if (p) setLogsPath(p);
                  }}
                >Browse</button>
              </div>
            </div>

            <div className="pt-2">
              <button
                className={`rounded px-4 py-2 text-white shadow ${saving ? 'bg-gray-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'}`}
                disabled={saving}
                onClick={async () => {
                  try {
                    setSaving(true);
                    await (window as any).api?.updateSettings({ employee_data_path: employeePath, logs_path: logsPath });
                    toast.success('Settings Saved', 'Paths have been updated successfully.');
                    await refreshAppData();
                  } catch (err) {
                    console.error(err);
                    toast.error('Save Failed', 'Could not update settings.');
                  } finally {
                    setSaving(false);
                  }
                }}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border bg-white/80 p-5 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/60">
          <h2 className="text-lg font-semibold text-gray-900">Current Settings</h2>
          <div className="mt-4 space-y-3 text-sm text-gray-700">
            <div><span className="font-medium">Min Employee Rate:</span> {settings.min_employee_rate}</div>
            <div><span className="font-medium">Employer Rate:</span> {settings.employer_rate}</div>
            <div className="inline-flex items-center gap-2">
              <span className="font-medium">Auto Save:</span>
              <span className={`h-2.5 w-2.5 rounded-full ${settings.auto_save ? 'bg-emerald-500' : 'bg-gray-300'}`} />
              <span>{settings.auto_save ? 'Enabled' : 'Disabled'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;
