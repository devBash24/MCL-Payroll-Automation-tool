import React from 'react';
import { usePayroll } from '../../context/payrollContext';

export const Summary: React.FC = () => {
  const { summary } = usePayroll();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
      <SummaryCard label="Total Employees" value={summary.total_employee} />
      <SummaryCard label="Total Salary" value={summary.total_salary} prefix="$" />
      <SummaryCard label="Total EE" value={summary.total_ee} prefix="$" />
      <SummaryCard label="Total ER" value={summary.total_er} prefix="$" />
      <SummaryCard label="Total Contributions" value={summary.total_contributions} prefix="$" />
    </div>
  );
};

const SummaryCard: React.FC<{ label: string; value: number; prefix?: string }> = ({ label, value, prefix }) => (
  <div className="rounded-xl border bg-white p-4 shadow">
    <div className="text-xs text-gray-500">{label}</div>
    <div className="mt-1 text-lg font-semibold">{prefix}{Number(value || 0).toLocaleString()}</div>
  </div>
);

