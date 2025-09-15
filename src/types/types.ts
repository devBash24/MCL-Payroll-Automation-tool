export interface IAppData {
    id: string;
    first_name: string;
    last_name: string;
    company: string;
    cert_number?: string;
}

export interface IDashboardData {
    total_employee: number;
    total_certificate: number;
    total_company: number;
}

export interface IAppSettings {
    min_employee_rate: number;
    employer_rate: number;
    auto_save: boolean;
    employee_data_path: string;
    logs_path: string;
}

// Payroll parsing types
export interface IPayrollRow {
    id: string;
    first_name: string;
    last_name: string;
    salary: number;
    ee: number;
    er: number;
    voluntary_contribution: number;
    voluntary_percentage: number;
    total_contribution: number;
    cert_number: string;
    company: string;
    note?: string;
}

export type FileStatus = 'queued' | 'processing' | 'done' | 'error';

export interface IPayrollFile {
    id: string; // guid
    name: string;
    path: string;
    status: FileStatus;
    message?: string;
    rows?: IPayrollRow[];
}

export interface IPayrollSummary {
    total_employee: number;
    total_salary: number;
    total_ee: number;
    total_er: number;
    total_contributions: number;
}

export interface IPerFileState {
    formPath?: string;
    processing?: boolean;
    error?: string;
    result?: any;
    live?: {
      total: number;
      index: number;
    } | null;
  }
  
