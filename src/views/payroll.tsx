import React, { useMemo, useState } from 'react';
import { PayrollProvider, usePayroll } from '../context/payrollContext';
import { FilePicker } from '../components/payroll/FilePicker';
import { StatusTable } from '../components/payroll/StatusTable';
import { ResultsTable } from '../components/payroll/ResultsTable';
import { Stepper } from '../components/payroll/Stepper';

const PayrollInner: React.FC = () => {
  const { step, files, nextStep, prevStep, parseAll, clearAll } = usePayroll();
  const [sagicorBusy, setSagicorBusy] = useState(false);
  const [sagicorResults, setSagicorResults] = useState<any | null>(null);
  const [sagicorError, setSagicorError] = useState<string | undefined>();

  const canNext = useMemo(() => (step === 1 ? files.length > 0 : true), [step, files.length]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Payroll</h1>
        <Stepper step={step} />
      </div>

      {/* Step 1: Select files */}
      {step === 1 && (
        <div className="space-y-4">
          <FilePicker />
          <div className="flex items-center gap-3">
            <button
              className={`rounded px-3 py-2 text-white shadow ${canNext ? 'bg-gray-900 hover:bg-gray-800' : 'bg-gray-300 cursor-not-allowed'}`}
              onClick={() => canNext && nextStep()}
              disabled={!canNext}
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Parse */}
      {step === 2 && (
        <div className="space-y-4">
          <StatusTable />
          <div className="flex items-center gap-3">
            <button className="rounded px-3 py-2 border" onClick={prevStep}>Back</button>
            <button className="rounded bg-gray-900 px-3 py-2 text-white" onClick={async () => { await parseAll(); }}>
              Parse All Files
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Results */}
      {step === 3 && (
        <div className="space-y-4">
          <ResultsTable />
          <div className="flex items-center gap-3">
            <button className="rounded px-3 py-2 border" onClick={prevStep}>Back</button>
            <button className="rounded bg-gray-900 px-3 py-2 text-white" onClick={nextStep}>Continue</button>
          </div>
        </div>
      )}

      {/* Step 4: Sagicor */}
      {step === 4 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              className="rounded border px-3 py-2"
              onClick={() => { setSagicorResults(null); setSagicorError(undefined); clearAll(); }}
            >
              Refresh
            </button>
            <button
              className={`rounded px-3 py-2 text-white shadow ${sagicorBusy ? 'bg-emerald-300 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'}`}
              disabled={sagicorBusy}
              onClick={async () => {
                try {
                  setSagicorError(undefined);
                  setSagicorResults(null);
                  const paths: string[] = await (window as any).api?.openSagicorFormsDialog();
                  if (!paths || paths.length === 0) return;
                  setSagicorBusy(true);
                  const allRows = files.flatMap((f) => f.rows || []);
                  const resp = await (window as any).api?.processSagicorForms(paths, allRows);
                  setSagicorResults(resp);
                } catch (err: any) {
                  setSagicorError(String(err?.message || err));
                } finally {
                  setSagicorBusy(false);
                }
              }}
            >
              {sagicorBusy ? 'Processing…' : 'Process Sagicor Form(s)'}
            </button>
          </div>
          {sagicorError && (
            <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {sagicorError}
            </div>
          )}
          {sagicorResults && (
            <div className="space-y-3 rounded border bg-white p-3 shadow">
              {sagicorResults?.stats && (
                <div className="text-sm text-gray-700">
                  <span className="font-semibold">Summary:</span>
                  <span className="ml-2">Total: {sagicorResults.stats.total_files}</span>
                  <span className="ml-2 text-emerald-700">Succeeded: {sagicorResults.stats.succeeded}</span>
                  <span className="ml-2 text-red-700">Failed: {sagicorResults.stats.failed}</span>
                </div>
              )}
              <ul className="space-y-2">
                {(sagicorResults.results || []).map((r: any, idx: number) => (
                  <li key={idx} className="rounded border p-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="truncate mr-3" title={r.form_path}>{r.form_path?.split(/[/\\]/).pop() || r.form_path}</span>
                      <span className={`px-2 py-0.5 rounded-full text-xs ${r.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{r.ok ? 'OK' : 'ERROR'}</span>
                    </div>
                    {r.ok ? (
                      <div className="mt-1 text-gray-700">
                        <span className="mr-3">Total Errors: {r.summary?.total_errors ?? 0}</span>
                        <span className="mr-3">Cert Not Found: {r.summary?.certificate_not_found ?? 0}</span>
                        <span className="mr-3">Voluntary Mismatch: {r.summary?.voluntary_mismatch ?? 0}</span>
                        <span className="mr-3">Other: {r.summary?.other_errors ?? 0}</span>
                      </div>
                    ) : (
                      <div className="mt-1 text-red-700">{r.error}</div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex items-center gap-3">
            <button className="rounded px-3 py-2 border" onClick={prevStep}>Back</button>
          </div>
        </div>
      )}
    </div>
  );
};

const PayrollView: React.FC = () => (
  <PayrollProvider>
    <PayrollInner />
  </PayrollProvider>
);

export default PayrollView;
