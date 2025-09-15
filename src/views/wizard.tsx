import {useState} from 'react';
import { PayrollProvider} from '../context/payrollContext';
import {ResultsModal} from './../components/wizard/resultModal'
import {IPerFileState} from '../types/types'
import { PayrollInner } from '../components/wizard/payrollInner';

const PayrollView: React.FC = () => {
  const [activeErrors, setActiveErrors] = useState<{ fileId: string; open: boolean } | null>(null);
  const [perFile, setPerFile] = useState<Record<string, IPerFileState>>({});

  return (
    <PayrollProvider>
      <PayrollInner activeErrors={activeErrors} setActiveErrors={setActiveErrors} perFile={perFile} setPerFile={setPerFile} />
      <ResultsModal activeErrors={activeErrors} setActiveErrors={setActiveErrors} perFile={perFile} />
    </PayrollProvider>
  );
};

export default PayrollView;
