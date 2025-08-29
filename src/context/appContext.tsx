import { createContext, useContext, useEffect, useState } from "react";
import { IAppData, IDashboardData } from "../types/types";
import useGetDashboardStats from "../hooks/useDashboard";

interface IAppContext {
    data: IAppData[];
    dashboardStats: IDashboardData;
    addEmployee: (employee: IAppData) => Promise<void>;
    updateEmployee: (employee: IAppData) => Promise<void>;
    deleteEmployee: (employeeId: string) => Promise<void>;
}


const AppContext = createContext<IAppContext | null>(null);

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
    const [data,setData] = useState<IAppData[]>([]);
    const { dashboardStats } = useGetDashboardStats(data);

    useEffect(() => {
        const fetchAppData = async () => {
            const data = await window.api?.fetchAppData();
            setData(data);
        };
        fetchAppData();
    }, []);

    const updateDataAndSync = async (newData: IAppData[]) => {
        setData(newData);
        try {
            await window.api?.updateEmployeeData(newData);
        } catch (error) {
            console.error('Failed to sync data to backend:', error);
        }
    };

    const addEmployee = async (employee: IAppData) => {
        const newData = [...data, employee];
        await updateDataAndSync(newData);
    };

    const updateEmployee = async (employee: IAppData) => {
        const newData = data.map(emp => emp.id === employee.id ? employee : emp);
        await updateDataAndSync(newData);
    };

    const deleteEmployee = async (employeeId: string) => {
        const newData = data.filter(emp => emp.id !== employeeId);
        await updateDataAndSync(newData);
    };

  return <AppContext.Provider value={{ 
    data, 
    dashboardStats, 
    addEmployee, 
    updateEmployee, 
    deleteEmployee 
  }}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};