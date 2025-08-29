import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../../context/appContext';

interface CertificateHeaderProps {
  onAddEmployee: () => void;
  onExportData?: () => void;
}

export const CertificateHeader: React.FC<CertificateHeaderProps> = ({ 
  onAddEmployee, 
  onExportData 
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const {dashboardStats} = useAppContext()

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="flex items-start justify-between">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-gray-900">Certificate Manager</h1>
        <p className="mt-1 text-sm text-gray-600">Manage employee certificates and ensure compliance across your organization.</p>
      </div>
      <div className="flex items-center gap-8 text-right">
        <Stat value={dashboardStats.total_employee} label="Total" className="text-gray-900" />
        
        
        <div className="relative" ref={menuRef}>
          <button 
            onClick={() => setShowMenu(!showMenu)}
            className="flex items-center justify-center w-8 h-8 rounded-lg border bg-white/80 text-gray-600 hover:bg-gray-50 focus:ring-2 focus:ring-blue-500"
          >
            <IconThreeDots />
          </button>
          {showMenu && (
            <div className="absolute top-full right-0 mt-1 w-48 rounded-lg border bg-white shadow-lg z-50">
              <div className="py-1">
                <button 
                  onClick={() => {
                    onAddEmployee();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                  <IconPlus />
                  Add New Employee
                </button>
                <button 
                  onClick={() => {
                    onExportData?.();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                  <IconDownload />
                  Export Data
                </button>
              </div>
            </div>
          )}
        </div>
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

function IconThreeDots() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>
    </svg>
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

