import {useEffect, useState} from 'react';
import { PayrollProvider} from '../context/payrollContext';
import {ResultsModal} from './../components/wizard/resultModal'
import {IPerFileState} from '../types/types'
import { PayrollInner } from '../components/wizard/payrollInner';

const PayrollView: React.FC = () => {
  const [activeErrors, setActiveErrors] = useState<{ fileId: string; open: boolean } | null>(null);
  const [perFile, setPerFile] = useState<Record<string, IPerFileState>>({});

  // Persist UI-local modal/per-file state so users can return where they left off
  const PF_KEY = 'payroll_wizard_perfile_v1';
  const AE_KEY = 'payroll_wizard_active_errors_v1';
  useEffect(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(PF_KEY) : null;
      if (raw) setPerFile(JSON.parse(raw));
      const ae = typeof window !== 'undefined' ? window.localStorage.getItem(AE_KEY) : null;
      if (ae) setActiveErrors(JSON.parse(ae));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') window.localStorage.setItem(PF_KEY, JSON.stringify(perFile));
    } catch {}
  }, [perFile]);
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        if (activeErrors) window.localStorage.setItem(AE_KEY, JSON.stringify(activeErrors));
        else window.localStorage.removeItem(AE_KEY);
      }
    } catch {}
  }, [activeErrors]);

  return (
    <PayrollProvider>
      <PayrollInner activeErrors={activeErrors} setActiveErrors={setActiveErrors} perFile={perFile} setPerFile={setPerFile} />
      <ResultsModal activeErrors={activeErrors} setActiveErrors={setActiveErrors} perFile={perFile} />
    </PayrollProvider>
  );
};

export default PayrollView;
