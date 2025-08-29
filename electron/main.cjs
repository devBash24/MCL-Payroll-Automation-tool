const { app, BrowserWindow,ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');

let backendProcess = null;

// Older GPUs/drivers on Server 2012 R2 can cause crashes/blank screens
app.disableHardwareAcceleration();

function waitForBackend(url, timeoutMs = 120000, intervalMs = 300) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const req = http.get(url, (res) => {
        // any response is fine; just means server is up
        res.resume();
        resolve(true);
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) return reject(new Error('Backend did not start in time'));
        setTimeout(tryOnce, intervalMs);
      });
      req.setTimeout(2000, () => {
        req.destroy();
      });
    };
    tryOnce();
  });
}

// Global backend configuration
const BACKEND_PORT = process.env.BACKEND_PORT || '5001';
const BACKEND_HOST = process.env.BACKEND_HOST || '127.0.0.1';

function startBackend() {
  const isPackaged = app.isPackaged;
  const port = BACKEND_PORT;
  const host = BACKEND_HOST;

  if (isPackaged) {
    const exe = process.platform === 'win32' ? 'flask-backend.exe' : 'flask-backend';
    const exePath = path.join(process.resourcesPath, 'backend', exe);
    backendProcess = spawn(exePath, [], { stdio: 'ignore' });
  } else {
    const py = process.env.PYTHON || 'python';
    backendProcess = spawn(py, ['backend/app.py'], { stdio: 'inherit' });
  }

  backendProcess.on('exit', (code, signal) => {
    // eslint-disable-next-line no-console
    console.log(`Backend exited code=${code} signal=${signal}`);
  });

  return waitForBackend(`http://${host}:${port}/api/hello`).catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Failed waiting for backend:', err);
  });
}

function stopBackend() {
  if (backendProcess && !backendProcess.killed) {
    try {
      backendProcess.kill();
    } catch {}
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 700,
    webPreferences: {
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  const isPackaged = app.isPackaged;
  const devUrl = process.env.VITE_DEV_SERVER_URL;

  // Show UI immediately so we can display a startup screen
  if (!isPackaged && devUrl) {
    win.loadURL(devUrl);
  } else {
    const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
    win.loadFile(indexPath);
  }

  // Start backend in background (in dev only if enabled)
  const shouldSpawnInDev = process.env.SPAWN_BACKEND === '1';
  if (isPackaged || (!isPackaged && shouldSpawnInDev)) {
    startBackend();
  }
}


ipcMain.handle('fetch-app-data', async () => {
  try{
    const axios = require('axios');
    const response = await axios.get(`http://${BACKEND_HOST}:${BACKEND_PORT}/api/app-data`);
    if (response.status !== 200) {
      throw new Error('Failed to fetch dashboard data');
    }
    return response.data
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to fetch dashboard data:', error);
    throw error;
  }
});

ipcMain.handle('update-employee-data', async (event, data) => {
  try {
    const axios = require('axios');
    const response = await axios.post(`http://${BACKEND_HOST}:${BACKEND_PORT}/api/update-employee`, data);
    return response.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to update employee data:', error);
    throw error;
  }
});

ipcMain.handle('parse-csv-data', async (event, filepath) => {
  try {
    const axios = require('axios');
    const response = await axios.post(`http://${BACKEND_HOST}:${BACKEND_PORT}/api/parse-csv`, { filepath });
    return response.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to parse csv data:', error);
    throw error;
  }
});

// Open dialog for Sagicor form(s) (Excel only)
ipcMain.handle('dialog-open-sagicor-forms', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Sagicor Forms', extensions: ['xlsx', 'xls'] },
    ],
  });
  if (result.canceled) return [];
  return result.filePaths;
});

// Process selected Sagicor form files via backend API
ipcMain.handle('process-sagicor-forms', async (event, formPaths, data) => {
  try {
    const axios = require('axios');
    const response = await axios.post(`http://${BACKEND_HOST}:${BACKEND_PORT}/api/process-sagicor`, {
      form_paths: formPaths,
      data,
    });
    return response.data;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Failed to process Sagicor forms:', error);
    throw error;
  }
});

// Open file dialog to select up to 5 spreadsheet files
ipcMain.handle('dialog-open-files', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Spreadsheet Files', extensions: ['csv', 'xlsx', 'xls'] },
    ],
  });
  if (result.canceled) return [];
  return result.filePaths.slice(0, 5);
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  stopBackend();
});
