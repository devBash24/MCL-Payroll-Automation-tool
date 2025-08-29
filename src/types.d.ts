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



declare global {
    interface Window {
        api?: {
            fetchAppData: () => Promise<any>;
            fetchEmployeeData: (queryParams?: EmployeeQueryParams) => Promise<EmployeeApiResponse>;
            updateEmployeeData: (data: IAppData[]) => Promise<any>;
        };
    }
}

export {};
