const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  backendPort: process.env.BACKEND_PORT,
  ping: () => ipcRenderer.invoke('ping'),
  getBackendPort: () => ipcRenderer.invoke('getBackendPort'),
  platform: process.platform,
  versions: process.versions,

  fetchAppData: () => ipcRenderer.invoke('fetch-app-data'),
  fetchEmployeeData: () => ipcRenderer.invoke('fetch-employee-data'),
  fetchEmployees: () => ipcRenderer.invoke('fetch-employee-data'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  updateEmployeeData: (data) => ipcRenderer.invoke('update-employee-data', data),
  openBulkEmployeesDialog: () => ipcRenderer.invoke('dialog-open-bulk-employees'),
  bulkImportEmployees: (filepath, mode) => ipcRenderer.invoke('bulk-import-employees', filepath, mode),
  downloadEmployeesTemplate: () => ipcRenderer.invoke('download-employees-template'),
  exportEmployeesXlsx: () => ipcRenderer.invoke('export-employees-xlsx'),
  parseCsvData: (filepath) => ipcRenderer.invoke('parse-csv-data', filepath),
  openFilesDialog: () => ipcRenderer.invoke('dialog-open-files'),
  openSagicorFormsDialog: () => ipcRenderer.invoke('dialog-open-sagicor-forms'),
  processSagicorForms: (formPaths, data) => ipcRenderer.invoke('process-sagicor-forms', formPaths, data),
  openEmployeeDataFileDialog: () => ipcRenderer.invoke('dialog-open-employee-data'),
  openLogsFileDialog: () => ipcRenderer.invoke('dialog-open-logs'),
  updateSettings: (payload) => ipcRenderer.invoke('update-settings', payload),
  getBackendStatus: () => ipcRenderer.invoke('get-backend-status')
  ,restartBackend: () => ipcRenderer.invoke('restart-backend')
  ,getBackendLogs: () => ipcRenderer.invoke('get-backend-logs')
  ,getExcel: () => ipcRenderer.invoke('get-excel')
});
