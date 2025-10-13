import React, { useState, useEffect } from 'react';
import type { IAppData } from '../../types/types';
import { useToast } from '../../context/toastContext';
import Modal from '../ui/Modal';

interface EmployeeFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (employee: IAppData) => Promise<void>;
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
  const [isSaving, setIsSaving] = useState(false);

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
    setIsSaving(false); // Reset saving state when modal opens/closes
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const employeeData: IAppData = {
      ...formData
    };

    setIsSaving(true);
    
    try {
      await onSave(employeeData);
      // Only close modal if save was successful
      onClose();
    } catch (error) {
      // Parse backend validation errors and map to form fields
      const errorMessage = (error as Error)?.message || String(error);
      console.error('Save failed:', errorMessage);
      
      // Map backend errors to form field errors
      const newErrors: Record<string, string> = {};
      
      if (errorMessage.includes('Duplicate employee id') || errorMessage.includes('employee id') || errorMessage.includes('id')) {
        newErrors.id = 'This employee ID already exists';
      }
      
      if (errorMessage.includes('Duplicate certificate') || errorMessage.includes('certificate number')) {
        newErrors.cert_number = 'This certificate number is already in use';
      }
      
      if (errorMessage.includes('Invalid certificate format')) {
        newErrors.cert_number = 'Invalid format. Use V120-xxxxx or V120-xxxxx-';
      }
      
      if (errorMessage.includes('first_name') || errorMessage.includes('First name')) {
        newErrors.first_name = 'First name is required';
      }
      
      if (errorMessage.includes('last_name') || errorMessage.includes('Last name')) {
        newErrors.last_name = 'Last name is required';
      }
      
      if (errorMessage.includes('company') || errorMessage.includes('Company')) {
        newErrors.company = 'Company is required';
      }
      
      // Set field errors so user can see exactly what's wrong
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors);
      }
      
      // Don't close modal - let user fix the errors
      // Toast notification is already shown by context
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (field: keyof IAppData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} title={employee ? 'Edit Employee' : 'Add New Employee'} onClose={onClose} size="md">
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
                className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.cert_number ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="Enter certificate number (optional)"
              />
              {errors.cert_number && (
                <p className="mt-1 text-xs text-red-600">{errors.cert_number}</p>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex-1 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? 'Saving...' : (employee ? 'Update' : 'Add')} Employee
              </button>
            </div>
          </form>
    </Modal>
  );
};

// Close button provided by Modal header
