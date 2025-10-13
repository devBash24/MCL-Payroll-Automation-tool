import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { IPayrollFile, IPayrollRow, IPayrollSummary } from '../types/types';
import { useToast } from './toastContext';

type WizardStep = 1 | 2 | 3 | 4;

interface IPayrollContext {
  files: IPayrollFile[];
  step: WizardStep;
  summary: IPayrollSummary;
  addFiles: (paths: string[]) => void;
  removeFile: (id: string) => void;
  clearAll: () => void;
  parseAll: () => Promise<void>;
  parseOne: (id: string) => Promise<void>;
  nextStep: () => void;
  prevStep: () => void;
}

const PayrollContext = createContext<IPayrollContext | null>(null);
const STORAGE_KEY = 'payroll_wizard_state_v1';

const genId = () => Math.random().toString(36).slice(2);

export const PayrollProvider = ({ children }: { children: React.ReactNode }) => {
  const toast = useToast();
  
  // Initialize from localStorage if present
  const [files, setFiles] = useState<IPayrollFile[]>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.files)) return parsed.files as IPayrollFile[];
    } catch {}
    return [];
  });
  const [step, setStep] = useState<WizardStep>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
      if (!raw) return 1;
      const parsed = JSON.parse(raw);
      const s = Number(parsed?.step);
      return (s >= 1 && s <= 4 ? s : 1) as WizardStep;
    } catch {}
    return 1;
  });

  // Persist to localStorage whenever files/step change
  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const payload = JSON.stringify({ files, step });
      window.localStorage.setItem(STORAGE_KEY, payload);
    } catch {}
  }, [files, step]);

  const addFiles = useCallback((paths: string[]) => {
    setFiles((prev) => {
      const remaining = 5 - prev.length;
      const toAdd = paths.slice(0, remaining).map((p) => ({
        id: genId(),
        name: p.split(/[/\\]/).pop() || p,
        path: p,
        status: 'queued' as const,
      }));
      return [...prev, ...toAdd];
    });
  }, []);

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setFiles([]);
    setStep(1);
    try {
      if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  const computeSummary = useCallback((rowsList: IPayrollRow[]): IPayrollSummary => {
    return rowsList.reduce(
      (acc, r) => ({
        total_employee: acc.total_employee + 1,
        total_salary: acc.total_salary + (r.salary || 0),
        total_ee: acc.total_ee + (r.ee || 0),
        total_er: acc.total_er + (r.er || 0),
        total_contributions: acc.total_contributions + (r.total_contribution || 0),
      }),
      { total_employee: 0, total_salary: 0, total_ee: 0, total_er: 0, total_contributions: 0 }
    );
  }, []);

  const parseOne = useCallback(async (id: string) => {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, status: 'processing', message: undefined } : f)));
    try {
      const target = files.find((f) => f.id === id);
      if (!target) return;
      const resp = await (window as any).api?.parseCsvData(target.path);
      const rows: IPayrollRow[] = Array.isArray(resp?.data) ? resp.data : Array.isArray(resp) ? resp : [];
      
      if (rows.length === 0) {
        // No data parsed - could be empty file or wrong format
        const errorMsg = 'No payroll data found in file';
        setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, status: 'error', message: errorMsg } : f)));
        toast.error('Parse Failed', `${target.name}: ${errorMsg}`);
      } else {
        setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, status: 'done', rows } : f)));
        toast.success('Parse Complete', `${target.name}: Parsed ${rows.length} employee records`);
      }
    } catch (err: any) {
      const errorMessage = String(err?.message || err);
      setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, status: 'error', message: errorMessage } : f)));
      
      // Show toast notification with file name and error
      const target = files.find((f) => f.id === id);
      const fileName = target?.name || 'File';
      toast.error('Parse Failed', `${fileName}: ${errorMessage}`);
    }
  }, [files, toast]);

  const parseAll = useCallback(async () => {
    for (const f of files) {
      // eslint-disable-next-line no-await-in-loop
      await parseOne(f.id);
    }
    setStep(3);
  }, [files, parseOne]);

  const nextStep = () => setStep((s) => Math.min(4, (s + 1) as WizardStep) as WizardStep);
  const prevStep = () => setStep((s) => Math.max(1, (s - 1) as WizardStep) as WizardStep);

  const summary = useMemo(() => {
    const allRows = files.flatMap((f) => f.rows || []);
    return computeSummary(allRows);
  }, [files, computeSummary]);

  return (
    <PayrollContext.Provider
      value={{ files, step, summary, addFiles, removeFile, clearAll, parseAll, parseOne, nextStep, prevStep }}
    >
      {children}
    </PayrollContext.Provider>
  );
};

export const usePayroll = () => {
  const ctx = useContext(PayrollContext);
  if (!ctx) throw new Error('usePayroll must be used within PayrollProvider');
  return ctx;
};
