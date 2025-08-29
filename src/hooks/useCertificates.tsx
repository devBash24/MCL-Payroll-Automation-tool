import { useEffect, useState, useMemo, useCallback } from "react";
import { IAppData } from "../types/types";

interface IFilterState {
    search: string;
    company: string;
    certFilter: 'with' | 'without' | '';
}

interface ISortState {
    sortBy: keyof IAppData;
    sortOrder: 'asc' | 'desc';
}

interface IPaginationState {
    page: number;
    pageSize: number;
}

const useCertificates = (data: IAppData[]) => {
    const [filters, setFilters] = useState<IFilterState>({
        search: '',
        company: '',
        certFilter: ''
    });
    
    const [sort, setSort] = useState<ISortState>({
        sortBy: 'id',
        sortOrder: 'asc'
    });
    
    const [pagination, setPagination] = useState<IPaginationState>({
        page: 1,
        pageSize: 10
    });

    // Get unique companies for filter dropdown
    const companies = useMemo(() => {
        const uniqueCompanies = Array.from(new Set(data.map(item => item.company).filter(Boolean)));
        return uniqueCompanies.sort();
    }, [data]);

    // Apply filters
    const filteredData = useMemo(() => {
        let filtered = [...data];

        // Search filter
        if (filters.search) {
            const searchTerm = filters.search.toLowerCase();
            filtered = filtered.filter(item =>
                item.id.toLowerCase().includes(searchTerm) ||
                item.first_name.toLowerCase().includes(searchTerm) ||
                item.last_name.toLowerCase().includes(searchTerm) ||
                item.company.toLowerCase().includes(searchTerm) ||
                (item.cert_number && item.cert_number.toLowerCase().includes(searchTerm))
            );
        }

        // Company filter
        if (filters.company) {
            filtered = filtered.filter(item => item.company === filters.company);
        }

        // Certificate filter
        if (filters.certFilter === 'with') {
            filtered = filtered.filter(item => item.cert_number && item.cert_number.trim() !== '');
        } else if (filters.certFilter === 'without') {
            filtered = filtered.filter(item => !item.cert_number || item.cert_number.trim() === '');
        }

        return filtered;
    }, [data, filters]);

    // Apply sorting
    const sortedData = useMemo(() => {
        const sorted = [...filteredData];
        sorted.sort((a, b) => {
            const aValue = a[sort.sortBy] || '';
            const bValue = b[sort.sortBy] || '';
            
            if (typeof aValue === 'string' && typeof bValue === 'string') {
                const comparison = aValue.toLowerCase().localeCompare(bValue.toLowerCase());
                return sort.sortOrder === 'asc' ? comparison : -comparison;
            }
            
            if (aValue < bValue) return sort.sortOrder === 'asc' ? -1 : 1;
            if (aValue > bValue) return sort.sortOrder === 'asc' ? 1 : -1;
            return 0;
        });
        return sorted;
    }, [filteredData, sort]);

    // Apply pagination
    const paginatedData = useMemo(() => {
        const startIndex = (pagination.page - 1) * pagination.pageSize;
        const endIndex = startIndex + pagination.pageSize;
        return sortedData.slice(startIndex, endIndex);
    }, [sortedData, pagination]);

    // Pagination metadata
    const paginationMeta = useMemo(() => {
        const total = sortedData.length;
        const totalPages = Math.ceil(total / pagination.pageSize) || 1;
        const hasNext = pagination.page < totalPages;
        const hasPrev = pagination.page > 1;

        return {
            page: pagination.page,
            pageSize: pagination.pageSize,
            total,
            totalPages,
            hasNext,
            hasPrev
        };
    }, [sortedData.length, pagination]);

    // Update functions
    const updateFilters = useCallback((newFilters: Partial<IFilterState>) => {
        setFilters(prev => ({ ...prev, ...newFilters }));
        setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
    }, []);

    const updateSort = useCallback((newSort: Partial<ISortState> | { sortBy: string; sortOrder: 'asc' | 'desc' }) => {
        if ('sortBy' in newSort && typeof newSort.sortBy === 'string') {
            // Validate that sortBy is a valid key of IAppData
            const validKeys: (keyof IAppData)[] = ['id', 'first_name', 'last_name', 'company', 'cert_number'];
            const sortBy = validKeys.includes(newSort.sortBy as keyof IAppData) 
                ? (newSort.sortBy as keyof IAppData) 
                : 'id';
            setSort(prev => ({ ...prev, sortBy, sortOrder: newSort.sortOrder || prev.sortOrder }));
        } else {
            setSort(prev => ({ ...prev, ...newSort }));
        }
        setPagination(prev => ({ ...prev, page: 1 })); // Reset to first page
    }, []);

    const updatePage = useCallback((page: number) => {
        setPagination(prev => ({ ...prev, page }));
    }, []);

    const updatePageSize = useCallback((pageSize: number) => {
        setPagination(prev => ({ ...prev, pageSize, page: 1 }));
    }, []);

    // Reset page when filters change
    useEffect(() => {
        setPagination(prev => ({ ...prev, page: 1 }));
    }, [filters.search, filters.company, filters.certFilter]);

    return {
        // Data
        data: paginatedData,
        totalData: sortedData,
        
        // State
        filters,
        sort,
        pagination: paginationMeta,
        companies,
        
        // Actions
        updateFilters,
        updateSort,
        updatePage,
        updatePageSize
    };
};

export default useCertificates;
