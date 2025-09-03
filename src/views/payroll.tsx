import React, { useMemo } from 'react';
import { PayrollProvider, usePayroll } from '../context/payrollContext';
import { PayrollDropzone } from '../components/payroll/Dropzone';
import { StatusTable } from '../components/payroll/StatusTable';
import { ResultsTable } from '../components/payroll/ResultsTable';
import { Stepper } from '../components/payroll/Stepper';
import { SagicorTable } from '../components/payroll/SagicorTable';
import { WizardFooter } from '../components/payroll/WizardFooter';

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
          <PayrollDropzone />
          <WizardFooter onNext={() => canNext && nextStep()} disableNext={!canNext} />
        </div>
      )}

      {/* Step 2: Parse */}
      {step === 2 && (
        <div className="space-y-4">
          <StatusTable />
          <WizardFooter onBack={prevStep} onNext={async () => { await parseAll(); }} nextLabel="Parse All Files" />
        </div>
      )}

      {/* Step 3: Results */}
      {step === 3 && (
        <div className="space-y-4">
          <ResultsTable />
          <WizardFooter onBack={prevStep} onNext={nextStep} />
        </div>
      )}

      {/* Step 4: Sagicor */}
      {step === 4 && (
        <div className="space-y-4">
          <SagicorTable />
          <WizardFooter onBack={prevStep} />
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
