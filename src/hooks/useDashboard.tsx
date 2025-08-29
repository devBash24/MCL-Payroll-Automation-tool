import { useEffect, useState } from "react";
import { IDashboardData, IAppData } from "../types/types";


interface IStatus {
    loading: 'loading' | 'success' | 'error';
    message: string | null;
}







const useGetDashboardStats = (data:IAppData[]) => {
    const [dashboardStats, setDashboardStats] = useState<IDashboardData>({
        total_company: 0,
        total_employee: 0,
        total_certificate: 0,
    });

    useEffect(() => {
        const transformData = () => {
            const total_company = new Set(data.map(item => item.company)).size;
            const total_employee = data.length;
            const total_certificate = data.filter(item => item.cert_number).length;
            return {
                total_company,
                total_employee,
                total_certificate,
            };
        };
        const stats = transformData();
        setDashboardStats(stats);
    }, [data]);

    return { dashboardStats };
};

export default useGetDashboardStats;


