import React, { useMemo } from 'react';
import { PayrollProvider, usePayroll } from '../context/payrollContext';
import { FilePicker } from '../components/payroll/FilePicker';
import { StatusTable } from '../components/payroll/StatusTable';
import { ResultsTable } from '../components/payroll/ResultsTable';
import { Stepper } from '../components/payroll/Stepper';
import { SagicorTable } from '../components/payroll/SagicorTable';

const PayrollInner: React.FC = () => {
  const { step, files, nextStep, prevStep, parseAll } = usePayroll();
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
          <SagicorTable />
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

