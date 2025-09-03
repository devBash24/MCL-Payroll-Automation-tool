import React from 'react';
import { useNavigate } from 'react-router-dom';
import { StatsCard } from '../components/view/StatsCard';
import { Section } from '../components/view/Section';
import { QuickActions } from '../components/view/QuickActions';
import { ActivityList } from '../components/view/ActivityList';
import useGetDashboardStats from '../hooks/useDashboard';
import { useAppContext } from '../context/appContext';

const IconUser = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 21a8 8 0 0 0-16 0"></path>
    <circle cx="12" cy="7" r="4"></circle>
  </svg>
);
const IconShield = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
  </svg>
);
const IconAlert = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
    <line x1="12" y1="9" x2="12" y2="13"></line>
    <line x1="12" y1="17" x2="12.01" y2="17"></line>
  </svg>
);
const IconDollar = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <line x1="12" y1="1" x2="12" y2="23" />
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </svg>
);

export const Dashboard: React.FC = () => {
  const { dashboardStats } = useAppContext();
  const navigate = useNavigate();
  const handleGetExcel = async () => {
    const excel = await window.api?.getExcel();
    console.log(excel);
  };
  const exportEmployees = async () => {
    try {
      // Use app context data by navigating to certificates for richer export; or do simple fetch here
      // Minimal: trigger the certificates view export by navigation param
      navigate('/certificates');
    } catch (e) {}
  };
  const goAddEmployee = () => navigate('/certificates?action=add');
  const goUploadCertificate = () => navigate('/certificates?action=bulk');
  const goProcessPayroll = () => navigate('/payroll');
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600">Welcome back! Here's what's happening with your payroll.</p>
        </div>
        <div className="rounded-xl border bg-white/80 px-3 py-2 text-sm text-gray-700 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-white/60">
          <span role="img" aria-label="calendar">📅</span> {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          icon={<IconUser />}
          title="Total Employees"
          value={dashboardStats.total_employee}
          subtitle="Active workforce"
          accent="bg-brand-600 text-white"
          trend="+0%"
          trendColor="text-emerald-600"
        />
        <StatsCard
          icon={<IconShield />}
          title="With Certificate"
          value={dashboardStats.total_certificate}
          subtitle="Compliant employees"
          accent="bg-emerald-600 text-white"
          trend="100.0%"
          trendColor="text-emerald-600"
        />
        <StatsCard
          icon={<IconAlert />}
          title="Without Certificate"
          value={dashboardStats.total_employee - dashboardStats.total_certificate}
          subtitle="Needs attention"
          accent="bg-amber-500 text-white"
          trend="0.0%"
          trendColor="text-gray-500"
        />
        <StatsCard
          icon={<IconDollar />}
          title="Companies"
          value={dashboardStats.total_company}
          subtitle="Active companies"
          accent="bg-violet-600 text-white"
          trend="352 max"
          trendColor="text-emerald-600"
        />
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Section title="Quick Actions" action={<button className="rounded-lg border px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-50">+</button>} className="xl:col-span-1">
          <QuickActions
            items={[
              { icon: <IconUser />, label: 'Add Employee', description: 'Create profile', color: 'bg-brand-600 text-white', onClick: goAddEmployee },
              { icon: <IconDollar />, label: 'Process Payroll', description: 'Run cycle', color: 'bg-emerald-600 text-white', onClick: goProcessPayroll },
              { icon: <IconShield />, label: 'Upload Certificate', description: 'Bulk import', color: 'bg-violet-600 text-white', onClick: goUploadCertificate },
              { icon: <IconAlert />, label: 'Generate Report', description: 'Export data', color: 'bg-amber-500 text-white', onClick: exportEmployees },
            ]}
          />
        </Section>

        <Section title="Recent Activity" action={<span className="text-gray-400">~</span>} className="xl:col-span-2">
          <ActivityList
            items={[
              { label: 'New employee added', ago: '2 hours ago', color: 'bg-blue-500' },
              { label: 'Payroll processed', ago: '1 day ago', color: 'bg-emerald-500' },
              { label: 'Certificate updated', ago: '2 days ago', color: 'bg-violet-500' },
              { label: 'Settings modified', ago: '3 days ago', color: 'bg-amber-500' },
            ]}
          />
          <div className="mt-4 text-center">
            <button className="rounded-lg border px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">View All Activity</button>
          </div>
        </Section>
        <Section title="Excel" action={<button className="rounded-lg border px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-50">+</button>} className="xl:col-span-1">
          <button className="rounded-lg border px-2.5 py-1 text-sm text-gray-700 hover:bg-gray-50" onClick={handleGetExcel}>Get Excel</button>
        </Section>
      </div>
    </div>
  );
};

export default Dashboard;
