import type { IAppData } from './types/types';

export interface EmployeeQueryParams {
    page?: number;
    pageSize?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    search?: string;
    company?: string;
    certFilter?: 'with' | 'without' | '';
}

interface PaginationInfo {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
}

interface EmployeeApiResponse {
    data: any[];
    pagination: PaginationInfo;
    filters: {
        companies: string[];
    };
}



interface BackendStatus {
    ready: boolean;
    port: number | null;
    host: string;
}

declare global {
    interface Window {
        api?: {
            fetchAppData: () => Promise<any>;
            fetchEmployeeData: (queryParams?: EmployeeQueryParams) => Promise<EmployeeApiResponse>;
            fetchEmployees: () => Promise<IAppData[]>;
            getSettings: () => Promise<import('./types/types').IAppSettings | null>;
            updateEmployeeData: (data: IAppData[]) => Promise<any>;
            openFilesDialog: () => Promise<string[]>;
            openSagicorFormsDialog: () => Promise<string[]>;
            processSagicorForms: (formPaths: string[], data: any) => Promise<any>;
            openEmployeeDataFileDialog: () => Promise<string>;
            openLogsFileDialog: () => Promise<string>;
            updateSettings: (payload: Partial<import('./types/types').IAppSettings>) => Promise<any>;
            getBackendStatus: () => Promise<BackendStatus>;
            restartBackend: () => Promise<{ ok: boolean; error?: string }>;
            getExcel: () => Promise<any>;
        };
    }
}

export {};
