import { createContext, useContext, useEffect, useState } from "react";
import { IAppData, IAppSettings, IDashboardData } from "../types/types";
import useGetDashboardStats from "../hooks/useDashboard";
import { useToast } from "./toastContext";

interface IAppContext {
    data: IAppData[];
    dashboardStats: IDashboardData;
    addEmployee: (employee: IAppData) => Promise<void>;
    updateEmployee: (employee: IAppData) => Promise<void>;
    deleteEmployee: (employeeId: string) => Promise<void>;
    settings: IAppSettings | null;
    refreshAppData: () => Promise<void>;
    backendReady: boolean;
    isSyncing: boolean;
}


const AppContext = createContext<IAppContext | null>(null);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
    const [data,setData] = useState<IAppData[]>([]);
    const [settings,setSettings] = useState<IAppSettings|null>(null);
    const [backendReady, setBackendReady] = useState(false);
    const [isSyncing, setIsSyncing] = useState(false);
    const { dashboardStats } = useGetDashboardStats(data);
    const toast = useToast();

    const refreshAppData = async () => {
        try {
            // 1) Trigger settings migration and get latest settings
            let latestSettings: IAppSettings | null = null;
            try {
                latestSettings = (await window.api?.getSettings?.()) || null;
            } catch (e) {
                // ignore; will try combined endpoint as fallback
            }

            // 2) Fetch employees via split endpoint only
            let employees: IAppData[] | null = null;
            const respEmp = await window.api?.fetchEmployees?.();
            employees = Array.isArray(respEmp) ? (respEmp as IAppData[]) : [];

            setData(employees || []);
            setSettings(latestSettings);
        } catch (error) {
            console.error('Failed to fetch app data:', error);
            // Don't set empty data if backend isn't ready yet
            if (error instanceof Error && error.message !== 'Backend not ready yet') {
                setData([]);
            }
        }
    };

    const checkBackendStatus = async () => {
        try {
            const status = await window.api?.getBackendStatus();
            console.log('Backend status:', status); // Debug log
            const wasReady = backendReady;
            setBackendReady(status?.ready || false);
            
            // If backend just became ready, fetch data
            if (!wasReady && status?.ready) {
                console.log('Backend became ready, fetching data...'); // Debug log
                await refreshAppData();
            }
        } catch (error) {
            console.error('Failed to check backend status:', error);
            setBackendReady(false);
        }
    };

    useEffect(() => {
        let interval: any;

        // Only poll while backend is NOT ready
        if (!backendReady) {
            // Immediate check, then start polling
            checkBackendStatus();
            interval = setInterval(checkBackendStatus, 2000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [backendReady]);

    const updateDataAndSync = async (newData: IAppData[]) => {
        // Check if backend is ready before attempting save
        if (!backendReady) {
            console.error('Backend not ready, cannot save data');
            toast?.error?.('Backend Not Ready', 'The backend is still starting up. Please wait a moment and try again.');
            throw new Error('Backend not ready');
        }
        
        // Store original data for rollback
        const originalData = data;
        
        // Set syncing state to show loading indicators
        setIsSyncing(true);
        
        let result: any = null;
        
        try {
            console.log('Syncing data to backend:', newData.length, 'employees');
            
            // Send data to backend and wait for confirmation
            result = await window.api?.updateEmployeeData(newData);
            console.log('Data sync result:', result);
            
            // Check if backend returned an error
            if (result && !result.ok) {
                console.error('Backend returned error:', result.message);
                
                // Parse error message for specific validation errors
                const errorMessage = result.message || 'Unknown error occurred';
                const errorDetails = result.details || '';
                
                // Show specific error to user
                if (errorMessage.includes('Duplicate employee id')) {
                    toast?.error?.('Duplicate Employee ID', errorMessage);
                } else if (errorMessage.includes('Duplicate certificate')) {
                    toast?.error?.('Duplicate Certificate', errorMessage);
                } else if (errorMessage.includes('Invalid certificate format')) {
                    toast?.error?.('Invalid Certificate Format', errorMessage);
                } else if (errorMessage.includes('required')) {
                    toast?.error?.('Missing Required Field', errorMessage);
                } else {
                    toast?.error?.('Save Failed', `${errorMessage}${errorDetails ? '\n' + errorDetails : ''}`);
                }
                
                // Don't update UI state - keep original data
                throw new Error(errorMessage);
            }
            
            // Success - update UI with confirmed data
            setData(newData);
            console.log('Data successfully synced to backend');
            
        } catch (error) {
            console.error('Failed to sync data to backend:', error);
            
            // Show generic error if we haven't already shown a specific one
            const errorMessage = (error as Error)?.message || String(error);
            if (!errorMessage.includes('Backend not ready') && !result?.message) {
                toast?.error?.('Network Error', 'Failed to connect to backend. Please check your connection and try again.');
            }
            
            // Don't update UI - keep original data
            throw error; // Re-throw so calling code knows it failed
            
        } finally {
            // Always clear syncing state
            setIsSyncing(false);
        }
    };

    const addEmployee = async (employee: IAppData) => {
        console.log('Adding employee, backend ready:', backendReady);
        const newData = [...data, employee];
        await updateDataAndSync(newData);
    };

    const updateEmployee = async (employee: IAppData) => {
        console.log('Updating employee, backend ready:', backendReady);
        const newData = data.map(emp => emp.id === employee.id ? employee : emp);
        await updateDataAndSync(newData);
    };

    const deleteEmployee = async (employeeId: string) => {
        console.log('Deleting employee, backend ready:', backendReady);
        const newData = data.filter(emp => emp.id !== employeeId);
        await updateDataAndSync(newData);
    };

  return <AppContext.Provider value={{ 
    data, 
    dashboardStats, 
    addEmployee, 
    updateEmployee, 
    deleteEmployee,
    settings,
    refreshAppData,
    backendReady,
    isSyncing
  }}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
