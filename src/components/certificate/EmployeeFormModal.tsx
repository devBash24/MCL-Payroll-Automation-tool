import React, { useState, useEffect } from 'react';
import type { IAppData } from '../../types/types';
import { useToast } from '../../context/toastContext';

interface EmployeeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (employee: IAppData) => void;
  employee?: IAppData | null;
  companies: string[];
  existingEmployees: IAppData[];
}

export const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  employee,
  companies,
  existingEmployees
}) => {
  const toast = useToast();
  const [formData, setFormData] = useState<IAppData>({
    id: '',
    first_name: '',
    last_name: '',
    company: '',
    cert_number: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (employee) {
      setFormData(employee);
    } else {
      setFormData({
        id: '',
        first_name: '',
        last_name: '',
        company: '',
        cert_number: ''
      });
    }
    setErrors({});
  }, [employee, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    // Preserve dashes; remove only spaces and normalize case
    const norm = (v?: string) => (v || '').replace(/\s+/g, '').toUpperCase();

    if (!formData.id.trim()) {
      newErrors.id = 'Employee ID is required';
    } else if (!employee && existingEmployees.some(emp => emp.id === formData.id)) {
      newErrors.id = 'Employee ID already exists';
    }

    if (!formData.first_name.trim()) {
      newErrors.first_name = 'First name is required';
    }

    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Last name is required';
    }

    if (!formData.company.trim()) {
      newErrors.company = 'Company is required';
    }

    if (formData.cert_number && formData.cert_number.trim()) {
      const target = norm(formData.cert_number);
      const raw = (formData.cert_number || '').trim();
      const CERT_RE = /^V120-\d{4,5}-?$/i; // allow V120-xxxx or V120-xxxxx with optional trailing dash
      if (!CERT_RE.test(raw)) {
        newErrors.cert_number = 'Certificate must match V120-xxxxx or V120-xxxxx-';
        try { toast?.error?.('Invalid Certificate', 'Use V120-xxxxx or V120-xxxxx- format.'); } catch (_) {}
      }
      const existingCert = existingEmployees.find(emp => 
        norm(emp.cert_number) === target && emp.id !== formData.id
      );
      if (existingCert) {
        newErrors.cert_number = 'Certificate number already exists';
        // Toast a clear error when duplicate cert is detected
        try {
          toast?.error?.('Duplicate Certificate', 'That certificate number is already in use.');
        } catch (_) { /* noop */ }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const employeeData: IAppData = {
      ...formData
    };

    onSave(employeeData);
    onClose();
  };

  const handleInputChange = (field: keyof IAppData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              {employee ? 'Edit Employee' : 'Add New Employee'}
            </h2>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-gray-400 hover:text-gray-600"
            >
              <IconClose />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Employee ID *
              </label>
              <input
                type="text"
                value={formData.id}
                onChange={(e) => handleInputChange('id', e.target.value)}
                disabled={!!employee} // Disable when editing
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.id ? 'border-red-300' : 'border-gray-300'
                } ${employee ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                placeholder="Enter unique employee ID"
              />
              {errors.id && (
                <p className="mt-1 text-xs text-red-600">{errors.id}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                First Name *
              </label>
              <input
                type="text"
                value={formData.first_name}
                onChange={(e) => handleInputChange('first_name', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.first_name ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="Enter first name"
              />
              {errors.first_name && (
                <p className="mt-1 text-xs text-red-600">{errors.first_name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Last Name *
              </label>
              <input
                type="text"
                value={formData.last_name}
                onChange={(e) => handleInputChange('last_name', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.last_name ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="Enter last name"
              />
              {errors.last_name && (
                <p className="mt-1 text-xs text-red-600">{errors.last_name}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Company *
              </label>
              <select
                value={formData.company}
                onChange={(e) => handleInputChange('company', e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.company ? 'border-red-300' : 'border-gray-300'
                }`}
              >
                <option value="">Select company</option>
                {companies.map(company => (
                  <option key={company} value={company}>{company}</option>
                ))}
              </select>
              {errors.company && (
                <p className="mt-1 text-xs text-red-600">{errors.company}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Certificate Number
              </label>
              <input
                type="text"
                value={formData.cert_number || ''}
                onChange={(e) => handleInputChange('cert_number', e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter certificate number (optional)"
              />
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                {employee ? 'Update' : 'Add'} Employee
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

function IconClose() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  );
}
