import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../../context/appContext';

interface CertificateHeaderProps {
  onAddEmployee: () => void;
  onExportData?: () => void;
  onBulkImport?: () => void;
}

export const CertificateHeader: React.FC<CertificateHeaderProps> = ({ 
  onAddEmployee, 
  onExportData,
  onBulkImport,
}) => {
  const {dashboardStats} = useAppContext()

  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">Certificate Manager</h1>
        <p className="mt-1 text-sm text-gray-600">Manage employee certificates and ensure compliance across your organization.</p>
        <div className="mt-3 flex items-center gap-2">
          <button onClick={onAddEmployee} className="rounded bg-brand-600 px-3 py-1.5 text-sm text-white hover:bg-brand-700 flex items-center gap-1">
            <IconPlus /> Add Employee
          </button>
          {onBulkImport && (
            <button onClick={onBulkImport} className="rounded border px-3 py-1.5 text-sm hover:bg-gray-50">Bulk Import</button>
          )}
          {onExportData && (
            <button
              onClick={onExportData}
              className="rounded border border-brand-600 text-brand-700 px-3 py-1.5 text-sm hover:bg-brand-50 flex items-center gap-2"
            >
              <IconDownload />
              <span>Export to Excel</span>
              <span className="ml-1 rounded-full bg-emerald-100 text-emerald-700 px-2 py-0.5 text-[10px] font-semibold">XLSX</span>
            </button>
          )}
        </div>
      </div>
      <div className="text-right">
        <Stat value={dashboardStats.total_employee} label="Total" className="text-gray-900" />
      </div>
    </div>
  );
};

function Stat({ value, label, className }: { value: number | string; label: string; className?: string }) {
  return (
    <div>
      <div className={`text-2xl font-semibold ${className || ''}`}>{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}

function IconPlus() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  );
}

function IconDownload() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  );
}
