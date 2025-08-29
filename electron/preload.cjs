const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  backendUrl: process.env.BACKEND_URL || 'http://127.0.0.1:5001',
  fetchAppData: () => ipcRenderer.invoke('fetch-app-data'),
  fetchEmployeeData: () => ipcRenderer.invoke('fetch-employee-data'),
  updateEmployeeData: (data) => ipcRenderer.invoke('update-employee-data', data),
  parseCsvData: (filepath) => ipcRenderer.invoke('parse-csv-data', filepath),
  openFilesDialog: () => ipcRenderer.invoke('dialog-open-files'),
  openSagicorFormsDialog: () => ipcRenderer.invoke('dialog-open-sagicor-forms'),
  processSagicorForms: (formPaths, data) => ipcRenderer.invoke('process-sagicor-forms', formPaths, data)
});
