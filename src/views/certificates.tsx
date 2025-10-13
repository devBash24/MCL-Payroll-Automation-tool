import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CertificateHeader } from '../components/certificate/CertificateHeader';
import { CertificateTable, CertificateRow } from '../components/certificate/CertificateTable';
import { EmployeeFormModal } from '../components/certificate/EmployeeFormModal';
import { BulkImportModal } from '../components/certificate/BulkImportModal';
import { DeleteConfirmModal } from '../components/certificate/DeleteConfirmModal';
import { FilterBar } from '../components/certificate/FilterBar';
import { useAppContext } from '../context/appContext';
import { useToast } from '../context/toastContext';
import useCertificates from '../hooks/useCertificates';
import type { IAppData } from '../types/types';

export const CertificatesView: React.FC = () => {
  const { data, addEmployee, updateEmployee, deleteEmployee, refreshAppData } = useAppContext();
  const toast = useToast();
  
  const {
    data: certificateData,
    filters,
    sort,
    pagination,
    companies,
    updateFilters,
    updateSort,
    updatePage,
    updatePageSize
  } = useCertificates(data);

  // Modal states
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<IAppData | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const location = useLocation();

  // Open modals based on dashboard quick-action query param
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const action = params.get('action');
    if (action === 'add') {
      setSelectedEmployee(null);
      setShowEmployeeModal(true);
    } else if (action === 'bulk') {
      setShowBulkModal(true);
    }
  }, [location.search]);

  // Handlers
  const handleAddEmployee = () => {
    setSelectedEmployee(null);
    setShowEmployeeModal(true);
  };

  const handleEditEmployee = (employeeId: string) => {
    const employee = data.find(emp => emp.id === employeeId);
    if (employee) {
      setSelectedEmployee(employee);
      setShowEmployeeModal(true);
    }
  };

  const handleDeleteEmployee = (employeeId: string) => {
    const employee = data.find(emp => emp.id === employeeId);
    if (employee) {
      setSelectedEmployee(employee);
      setShowDeleteModal(true);
    }
  };

  const handleSaveEmployee = async (employee: IAppData) => {
    try {
      if (selectedEmployee) {
        console.log('Updating employee:', employee);
        await updateEmployee(employee);
        toast.success('Employee Updated', `${employee.first_name} ${employee.last_name} has been updated successfully.`);
      } else {
        console.log('Adding employee:', employee);
        await addEmployee(employee);
        toast.success('Employee Added', `${employee.first_name} ${employee.last_name} has been added successfully.`);
      }
    } catch (error) {
      // Error is already shown by updateDataAndSync in appContext
      // Just log it here for debugging
      console.error('Failed to save employee:', error);
      
      // Only show generic error if it's not already handled by context
      const errorMessage = (error as Error)?.message || String(error);
      if (!errorMessage.includes('Backend not ready') && 
          !errorMessage.includes('Duplicate') && 
          !errorMessage.includes('Invalid') && 
          !errorMessage.includes('required')) {
        toast.error('Save Failed', 'An unexpected error occurred. Please try again.');
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (selectedEmployee) {
      try {
        await deleteEmployee(selectedEmployee.id);
        toast.success('Employee Deleted', `${selectedEmployee.first_name} ${selectedEmployee.last_name} has been deleted successfully.`);
        setShowDeleteModal(false);
        setSelectedEmployee(null);
      } catch (error) {
        // Error is already shown by updateDataAndSync in appContext
        console.error('Failed to delete employee:', error);
        
        // Keep modal open on error so user can retry
        // Only show generic error if it's not already handled by context
        const errorMessage = (error as Error)?.message || String(error);
        if (!errorMessage.includes('Backend not ready')) {
          toast.error('Delete Failed', 'An unexpected error occurred. Please try again.');
        }
      }
    }
  };

  const handleExportData = async () => {
    try {
      const api = (window as any).api;
      if (!api || typeof api.exportEmployeesXlsx !== 'function') {
        // Dev fallback if main process hasn't registered the handler yet
        const csvContent = [
          'First Name,Last Name,Company,Certificate Number',
          ...data.map(emp => `${emp.first_name},${emp.last_name},${emp.company},"${emp.cert_number || ''}"`)
        ].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.setAttribute('hidden', '');
        a.setAttribute('href', url);
        a.setAttribute('download', 'employees.csv');
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        toast.info('Exported as CSV', 'Main process not updated yet; exported CSV instead.');
        return;
      }
      const res = await api.exportEmployeesXlsx();
      if (res?.ok) {
        toast.success('Export Complete', `Saved to ${res.path}`);
      } else if (res && res.message !== 'Canceled') {
        toast.error('Export Failed', String(res?.message || 'Unknown error'));
      }
    } catch (error) {
      console.error('Failed to export data:', error);
      toast.error('Export Failed', 'Failed to export data. Please try again.');
    }
  };

  // Transform app data to certificate rows
  const rows: CertificateRow[] = certificateData.map(item => ({
    id: item.id,
    firstName: item.first_name,
    lastName: item.last_name,
    company: item.company,
    certificateNo: item.cert_number || ''
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      <CertificateHeader 
        onAddEmployee={handleAddEmployee}
        onExportData={handleExportData}
        onBulkImport={() => setShowBulkModal(true)}
      />
      <FilterBar
        filters={filters as any}
        companies={companies}
        onChange={updateFilters}
        onClear={() => updateFilters({ search: '', company: '', certFilter: '' as any })}
      />
      <CertificateTable
        rows={rows}
        page={pagination.page}
        pageSize={pagination.pageSize}
        total={pagination.total}
        totalPages={pagination.totalPages}
        hasNext={pagination.hasNext}
        hasPrev={pagination.hasPrev}
        companies={companies}
        filters={filters}
        sort={sort}
        isLoading={false}
        onPageChange={updatePage}
        onSortChange={(sortBy, sortOrder) => updateSort({ sortBy, sortOrder })}
        onFilterChange={updateFilters}
        onEdit={handleEditEmployee}
        onDelete={handleDeleteEmployee}
      />

      {/* Employee Form Modal */}
      <EmployeeFormModal
        isOpen={showEmployeeModal}
        onClose={() => {
          setShowEmployeeModal(false);
          setSelectedEmployee(null);
        }}
        onSave={handleSaveEmployee}
        employee={selectedEmployee}
        companies={companies}
        existingEmployees={data}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setSelectedEmployee(null);
        }}
        onConfirm={handleConfirmDelete}
        employee={selectedEmployee}
      />

      {/* Bulk Import Modal */}
      <BulkImportModal
        isOpen={showBulkModal}
        onClose={() => setShowBulkModal(false)}
        onDone={async () => {
          setShowBulkModal(false);
          // Refresh via app context to pull latest employees after import
          try { await refreshAppData(); } catch {}
        }}
      />
    </div>
  );
};

export default CertificatesView;
