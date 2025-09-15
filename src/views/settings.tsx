import React, { useEffect, useState } from 'react';
import { useAppContext } from '../context/appContext';
import { useToast } from '../context/toastContext';

const SettingsView: React.FC = () => {
  const { settings, refreshAppData } = useAppContext();
  const toast = useToast();

  const [employeePath, setEmployeePath] = useState('');
  const [logsPath, setLogsPath] = useState('');
  const [minRate, setMinRate] = useState<string>('');
  const [employerRate, setEmployerRate] = useState<string>('');
  const [editMode, setEditMode] = useState<boolean>(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setEmployeePath(settings.employee_data_path || '');
      setLogsPath(settings.logs_path || '');
      const toPct = (v: any) => {
        const n = Number(v);
        return isNaN(n) ? '' : String(Math.round(n * 10000) / 100);
      };
      setMinRate(toPct(settings.min_employee_rate));
      setEmployerRate(toPct(settings.employer_rate));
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
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-600">{editMode ? 'Edit mode enabled' : 'View only'}</span>
          <button
            className={`rounded px-3 py-1.5 text-sm border ${editMode ? 'bg-amber-50 border-amber-400 text-amber-800' : 'bg-white hover:bg-gray-50 border-gray-300 text-gray-700'}`}
            onClick={() => setEditMode(v => !v)}
          >
            {editMode ? 'Disable Edit' : 'Enable Edit'}
          </button>
        </div>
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
                  disabled={!editMode || saving}
                  onChange={(e) => setEmployeePath(e.target.value)}
                />
                <button
                  className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                  disabled={!editMode || saving}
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
                  disabled={!editMode || saving}
                  onChange={(e) => setLogsPath(e.target.value)}
                />
                <button
                  className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                  disabled={!editMode || saving}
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
                disabled={saving || !editMode}
                onClick={async () => {
                  try {
                    setSaving(true);
                    // Parse percent inputs and convert to decimals
                    const parsedMinPct = minRate.trim() === '' ? undefined : Number(minRate);
                    const parsedEmployerPct = employerRate.trim() === '' ? undefined : Number(employerRate);

                    if (parsedMinPct !== undefined && (isNaN(parsedMinPct) || parsedMinPct < 0 || parsedMinPct > 100)) {
                      throw new Error('Minimum employee rate must be between 0 and 100');
                    }
                    if (parsedEmployerPct !== undefined && (isNaN(parsedEmployerPct) || parsedEmployerPct <= 0 || parsedEmployerPct > 100)) {
                      throw new Error('Employer rate must be greater than 0 and at most 100');
                    }

                    await (window as any).api?.updateSettings({
                      employee_data_path: employeePath,
                      logs_path: logsPath,
                      ...(parsedMinPct !== undefined ? { min_employee_rate: parsedMinPct / 100 } : {}),
                      ...(parsedEmployerPct !== undefined ? { employer_rate: parsedEmployerPct / 100 } : {}),
                    });
                    toast.success('Settings Saved', 'Settings have been updated successfully.');
                    await refreshAppData();
                  } catch (err) {
                    console.error(err);
                    const msg = (err as any)?.message || 'Could not update settings.';
                    toast.error('Save Failed', String(msg));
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
          <h2 className="text-lg font-semibold text-gray-900">Contribution Rates</h2>
          <div className="mt-4 space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700">Minimum Employee Rate (%)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="100"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-600"
                value={minRate}
                disabled={!editMode || saving}
                onChange={(e) => setMinRate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Employer Rate (%)</label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="100"
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-600"
                value={employerRate}
                disabled={!editMode || saving}
                onChange={(e) => setEmployerRate(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;
