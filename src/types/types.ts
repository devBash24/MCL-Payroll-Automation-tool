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
    data_path: string;
    base_url: string;
    auto_save: boolean;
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
