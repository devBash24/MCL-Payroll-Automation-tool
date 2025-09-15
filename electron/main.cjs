const { app, BrowserWindow, ipcMain, Notification } = require('electron')
const fs = require('fs')
const path = require('path')
const url = require('url')
const http = require('http')
const { spawn } = require('child_process');

const isDev = !!process.env.ELECTRON_START_URL

/** @type {BrowserWindow | null} */
let mainWindow = null
let backendProcess = null;
let backendPort = null;
const BACKEND_HOST = '127.0.0.1';

// Windows taskbar grouping & notifications: set App User Model ID
try {
  if (process.platform === 'win32') {
    let appUserModelId = 'com.example.payroll-automation-tool';
    try {
      const pkg = require('../package.json');
      if (pkg && pkg.build && pkg.build.appId) appUserModelId = pkg.build.appId;
    } catch {}
    app.setAppUserModelId(appUserModelId);
  }
} catch {}

// Resolve a resource path for packaged/dev
function resolveAssetPath(...parts) {
  try {
    if (app.isPackaged) return path.join(process.resourcesPath, ...parts);
  } catch {}
  return path.join(__dirname, '..', ...parts);
}

function showTestNotification(opts) {
  try {
    if (!Notification || !Notification.isSupported()) return false;
    const n = new Notification({
      title: (opts && opts.title) || 'Payroll Automation Tool',
      body: (opts && opts.body) || 'Notifications are configured and working.',
      icon: resolveAssetPath('assets', 'icon.png'),
      silent: true,
    });
    n.show();
    return true;
  } catch {
    return false;
  }
}

function waitForBackend(url, timeout = 30000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryConnect = () => {
      const req = http.get(url, (res) => {
        res.resume();
        console.log(`✅ Backend is ready at ${url}`);
        resolve(true);
      });
      
      req.on('error', (err) => {
        if (Date.now() - start > timeout) {
          reject(new Error(`Backend failed to start within ${timeout}ms`));
        } else {
          setTimeout(tryConnect, 500);
        }
      });
      
      req.setTimeout(2000, () => {
        req.destroy();
      });
    };
    tryConnect();
  });
}

async function startBackend() {
  return new Promise((resolve, reject) => {
    console.log('🚀 Starting Flask backend...');
    
    const isPackaged = app.isPackaged;
    // Choose Python executable name per platform
    let pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
    let scriptPath;
    let executablePath;
    
    if (isPackaged) {
      // For packaged app, prefer a bundled backend executable first
      const candidates = [];
      if (process.platform === 'win32') {
        candidates.push(
          path.join(process.resourcesPath, 'backend', 'dist', 'backend.exe'),
          path.join(process.resourcesPath, 'backend', 'backend.exe'),
          path.join(process.resourcesPath, 'backend', 'app.exe')
        );
      } else {
        candidates.push(
          path.join(process.resourcesPath, 'backend', 'dist', 'backend'),
          path.join(process.resourcesPath, 'backend', 'backend'),
          path.join(process.resourcesPath, 'backend', 'app')
        );
      }
      try {
        executablePath = candidates.find(p => fs.existsSync(p));
      } catch (e) {
        executablePath = undefined;
      }
      if (!executablePath) {
        // Fallback to Python script if no executable is found
        scriptPath = path.join(process.resourcesPath, 'backend', 'app.py');
      }
    } else {
      // For development, look in the project structure
      scriptPath = path.join(__dirname, '..', 'backend', 'app.py');
    }
    
    console.log(`📁 Script path: ${scriptPath}`);
    
    if (executablePath) {
      backendProcess = spawn(executablePath, [], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env }
      });
    } else {
      backendProcess = spawn(pythonCmd, [scriptPath], {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env }
      });
    }
    
    let portFound = false;
    
    // Listen for the port announcement
    backendProcess.stdout.on('data', (data) => {
      const output = data.toString();
      console.log(`Backend output: ${output.trim()}`);
      
      const portMatch = output.match(/FLASK_PORT:(\d+)/);
      if (portMatch && !portFound) {
        backendPort = parseInt(portMatch[1]);
        portFound = true;
        console.log(`🎯 Found backend port: ${backendPort}`);
        
        // Wait for backend to be ready
        waitForBackend(`http://${BACKEND_HOST}:${backendPort}/api/health`)
          .then(() => resolve(backendPort))
          .catch(reject);
      }
    });
    
    backendProcess.stderr.on('data', (data) => {
      const output = data.toString();
      console.error(`Backend error: ${output.trim()}`);

      const portMatch = output.match(/FLASK_PORT:(\d+)/);
      if (portMatch && !portFound) {
        backendPort = parseInt(portMatch[1]);
        portFound = true;
        console.log(`?? Found backend port: ${backendPort}`);

        // Wait for backend to be ready
        waitForBackend(`http://${BACKEND_HOST}:${backendPort}/api/health`)
          .then(() => resolve(backendPort))
          .catch(reject);
      }
    });
    
    backendProcess.on('error', (error) => {
      console.error('❌ Failed to start backend:', error);
      reject(error);
    });
    
    backendProcess.on('exit', (code, signal) => {
      console.log(`Backend process exited with code ${code} and signal ${signal}`);
      if (!portFound) {
        reject(new Error('Backend exited before announcing port'));
      }
    });
    
    // Timeout if no port is found
    setTimeout(() => {
      if (!portFound) {
        reject(new Error('Backend did not announce port within 30 seconds'));
      }
    }, 30000);
  });
}

function stopBackend() {
  if (backendProcess && !backendProcess.killed) {
    console.log('🛑 Stopping backend...');
    backendProcess.kill('SIGTERM');
    
    // Force kill after 5 seconds if it doesn't stop gracefully
    setTimeout(() => {
      if (!backendProcess.killed) {
        backendProcess.kill('SIGKILL');
      }
    }, 5000);
  }
}
async function createWindow() {
  console.log('🖼️ Creating main window...');
  
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.cjs'),
    },
    show: false, // Keep hidden until backend is ready\\n    icon: iconPath
  })

  try {
    // Start backend first and wait for it to be ready
    console.log('🚀 Starting Flask backend...');
    startBackend().catch((e) => console.error('Backend start error:', e));
    console.log('✅ Backend is ready, loading frontend...');

    // Load the frontend once backend is confirmed ready
    if (isDev) {
      await mainWindow.loadURL(process.env.ELECTRON_START_URL);
      // Show immediately after load in dev; dom-ready may have fired already
      mainWindow?.show();
      mainWindow?.webContents.openDevTools({ mode: 'detach' });
    } else {
      const indexPath = url.format({
        pathname: path.join(__dirname, '..', 'dist', 'index.html'),
        protocol: 'file:',
        slashes: true,
      });
      await mainWindow.loadURL(indexPath);
      mainWindow.once('ready-to-show', () => {
        mainWindow?.show();
        console.log('✅ Application ready!');
      });
    }

  } catch (error) {
    console.error('❌ Failed to start backend:', error);
    
    // Show error page instead of normal app
    const errorHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Backend Error</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
          }
          .error-container {
            text-align: center;
            padding: 40px;
            background: rgba(255, 255, 255, 0.1);
            border-radius: 15px;
            backdrop-filter: blur(10px);
            box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
            max-width: 500px;
          }
          h1 { color: #ff6b6b; margin-bottom: 20px; }
          .error-details { 
            background: rgba(0,0,0,0.2); 
            padding: 15px; 
            border-radius: 8px; 
            margin: 20px 0; 
            font-family: monospace; 
            font-size: 14px;
            word-break: break-all;
          }
          button {
            background: #ff6b6b;
            color: white;
            border: none;
            padding: 12px 24px;
            border-radius: 25px;
            cursor: pointer;
            font-size: 16px;
            margin: 10px;
          }
          button:hover { background: #ff5252; }
        </style>
      </head>
      <body>
        <div class="error-container">
          <h1>❌ Backend Failed to Start</h1>
          <p>The Flask backend server could not be started.</p>
          <div class="error-details">${error.message}</div>
          <button onclick="require('electron').remote?.getCurrentWindow().reload() || location.reload()">
            🔄 Retry
          </button>
          <button onclick="require('electron').remote?.getCurrentWindow().close() || window.close()">
            ❌ Close
          </button>
        </div>
      </body>
      </html>
    `;
    
    await mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(errorHtml)}`);
    mainWindow.show();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Example IPC endpoint used by preload's electron.ping()
ipcMain.handle('ping', () => {
  const res = fetch(`http://${BACKEND_HOST}:${backendPort}/api/health`)
  return res.json()
})
ipcMain.handle('getBackendPort', () => backendPort)


// IPC handlers
ipcMain.handle('fetch-app-data', async () => {
  // Synthesize legacy combined payload using new endpoints
  try {
    const axios = require('axios');
    const [empResp, setResp] = await Promise.all([
      axios.get(`http://${BACKEND_HOST}:${backendPort}/api/employees`),
      axios.get(`http://${BACKEND_HOST}:${backendPort}/api/settings`),
    ]);
    return { data: empResp.data?.data ?? [], settings: setResp.data?.settings ?? null };
  } catch (error) {
    console.error('Failed to fetch dashboard data:', error);
    throw error;
  }
});

// New split endpoints (optional use by renderer)
ipcMain.handle('fetch-employee-data', async () => {
  try {
    const axios = require('axios');
    try {
      const resp = await axios.get(`http://${BACKEND_HOST}:${backendPort}/api/employees`);
      return resp.data?.data ?? [];
    } catch (e) {
      // Fallback to combined endpoint
      const resp2 = await axios.get(`http://${BACKEND_HOST}:${backendPort}/api/app-data`);
      return resp2.data?.data ?? [];
    }
  } catch (error) {
    console.error('Failed to fetch employees:', error);
    throw error;
  }
});

ipcMain.handle('get-settings', async () => {
  try {
    const axios = require('axios');
    try {
      const resp = await axios.get(`http://${BACKEND_HOST}:${backendPort}/api/settings`);
      return resp.data?.settings ?? null;
    } catch (e) {
      const resp2 = await axios.get(`http://${BACKEND_HOST}:${backendPort}/api/app-data`);
      return resp2.data?.settings ?? null;
    }
  } catch (error) {
    console.error('Failed to get settings:', error);
    throw error;
  }
});

ipcMain.handle('update-employee-data', async (event, data) => {
  try {
    const axios = require('axios');
    const resp = await axios.put(`http://${BACKEND_HOST}:${backendPort}/api/employees`, data);
    return resp.data;
  } catch (error) {
    console.error('Failed to update employee data:', error);
    // Surface backend validation error to renderer when available
    const anyErr = /** @type {any} */ (error);
    const resp = anyErr && anyErr.response && anyErr.response.data;
    if (resp) return resp; // expected: { ok: false, message, details? }
    return { ok: false, message: String((anyErr && anyErr.message) || anyErr) };
  }
});

ipcMain.handle('parse-csv-data', async (event, filepath) => {
  try {
    const axios = require('axios');
    const response = await axios.post(`http://${BACKEND_HOST}:${backendPort}/api/parse-csv`, { filepath });
    return response.data;
  } catch (error) {
    console.error('Failed to parse csv data:', error);
    throw error;
  }
});

ipcMain.handle('dialog-open-sagicor-forms', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Sagicor Forms', extensions: ['xlsx', 'xls'] }],
  });
  if (result.canceled) return [];
  return result.filePaths;
});

ipcMain.handle('dialog-open-bulk-employees', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'Employees', extensions: ['xlsx', 'xls', 'json'] }],
  });
  if (result.canceled) return '';
  return (result.filePaths && result.filePaths[0]) || '';
});

ipcMain.handle('bulk-import-employees', async (event, filepath, mode) => {
  try {
    const axios = require('axios');
    const response = await axios.post(`http://${BACKEND_HOST}:${backendPort}/api/employees/bulk-import`, { filepath, mode });
    return response.data;
  } catch (error) {
    console.error('Failed to bulk import employees:', error);
    // Surface backend error response to renderer when available
    const anyErr = /** @type {any} */ (error);
    const resp = anyErr && anyErr.response && anyErr.response.data;
    if (resp) return resp; // expected shape: { ok: false, message, details? }
    return { ok: false, message: String((anyErr && anyErr.message) || anyErr) };
  }
});

ipcMain.handle('download-employees-template', async () => {
  try {
    const axios = require('axios');
    const fs = require('fs');
    const { dialog } = require('electron');
    const save = await dialog.showSaveDialog({
      title: 'Save Employees Template',
      defaultPath: 'employees_template.xlsx',
      filters: [{ name: 'Excel', extensions: ['xlsx'] }],
    });
    if (save.canceled || !save.filePath) return { ok: false, message: 'Canceled' };
    const resp = await axios.get(`http://${BACKEND_HOST}:${backendPort}/api/employees/template`, { responseType: 'arraybuffer' });
    fs.writeFileSync(save.filePath, Buffer.from(resp.data), { encoding: 'binary' });
    return { ok: true, path: save.filePath };
  } catch (error) {
    console.error('Failed to download template:', error);
    throw error;
  }
});

ipcMain.handle('export-employees-xlsx', async () => {
  try {
    const axios = require('axios');
    const fs = require('fs');
    const { dialog } = require('electron');
    const save = await dialog.showSaveDialog({
      title: 'Export Employees',
      defaultPath: 'employees.xlsx',
      filters: [{ name: 'Excel', extensions: ['xlsx'] }],
    });
    if (save.canceled || !save.filePath) return { ok: false, message: 'Canceled' };
    const resp = await axios.get(`http://${BACKEND_HOST}:${backendPort}/api/employees/export`, { responseType: 'arraybuffer' });
    fs.writeFileSync(save.filePath, Buffer.from(resp.data), { encoding: 'binary' });
    return { ok: true, path: save.filePath };
  } catch (error) {
    console.error('Failed to export employees:', error);
    const anyErr = /** @type {any} */ (error);
    const msg = (anyErr && anyErr.message) || String(anyErr);
    return { ok: false, message: msg };
  }
});

ipcMain.handle('process-sagicor-forms', async (event, formPaths, data) => {
  try {
    const axios = require('axios');
    const response = await axios.post(`http://${BACKEND_HOST}:${backendPort}/api/process-sagicor`, {
      form_paths: formPaths,
      data,
    });
    return response.data;
  } catch (error) {
    console.error('Failed to process Sagicor forms:', error);
    // If backend returned a structured JSON error, surface it to the renderer
    const anyErr = /** @type {any} */ (error);
    const resp = anyErr && anyErr.response && anyErr.response.data;
    if (resp) {
      return resp; // e.g. { ok: false, code, message, details }
    }
    return { ok: false, message: String((anyErr && anyErr.message) || anyErr) };
  }
});

ipcMain.handle('dialog-open-files', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Spreadsheet Files', extensions: ['csv', 'xlsx', 'xls'] }],
  });
  if (result.canceled) return [];
  return result.filePaths.slice(0, 5);
});

ipcMain.handle('dialog-open-employee-data', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openFile'],
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (result.canceled) return '';
  return (result.filePaths && result.filePaths[0]) || '';
});

ipcMain.handle('dialog-open-logs', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'createDirectory'],
    filters: [{ name: 'Logs', extensions: ['txt', 'log'] }],
  });
  if (result.canceled) return '';
  return (result.filePaths && result.filePaths[0]) || '';
});

ipcMain.handle('update-settings', async (event, payload) => {
  try {
    const axios = require('axios');
    const resp = await axios.put(`http://${BACKEND_HOST}:${backendPort}/api/settings`, payload);
    return resp.data;
  } catch (error) {
    console.error('Failed to update settings:', error);
    throw error;
  }
});

ipcMain.handle('get-excel', async () => {
  try {
    const axios = require('axios');
    const response = await axios.get(`http://${BACKEND_HOST}:${backendPort}/api/excel`);
    return response.data;
  } catch (error) {
    console.error('Failed to get excel:', error);
    throw error;
  }
});

ipcMain.handle('get-backend-status', async () => {
  return new Promise((resolve) => {
    const req = http.get(`http://${BACKEND_HOST}:${backendPort}/api/health`, (res) => {
      res.resume();
      resolve({ ready: true, host: BACKEND_HOST, port: Number(backendPort) });
    });
    req.on('error', () => resolve({ ready: false, host: BACKEND_HOST, port: Number(backendPort) }));
    req.setTimeout(1500, () => {
      req.destroy();
      resolve({ ready: false, host: BACKEND_HOST, port: Number(backendPort) });
    });
  });
});



ipcMain.handle('get-backend-logs', async () => {
  return { lines: LOG_BUFFER.slice(-MAX_LOG_LINES) };
});

ipcMain.handle('restart-backend', async () => {
  try {
    // Stop and start fresh
    stopBackend();
    backendPort = null;
    LOG_BUFFER.push('[info] Restarting backend');
    await startBackend();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err && err.message || err) };
  }
});


// Allow renderer to trigger a test notification
ipcMain.handle('notify-test', async (event, payload) => {
  const ok = showTestNotification(payload && typeof payload === 'object' ? payload : undefined);
  return { ok };
});



app.whenReady().then(() => {
  // Create the main window first
  createWindow();
  // Fire a sample notification on Windows to verify AppUserModelID wiring
  if (process.platform === 'win32') {
    setTimeout(() => { try { showTestNotification({ body: 'Welcome! Notifications are enabled.' }); } catch {} }, 700);
  }
})

app.on('window-all-closed', () => {
  // Ensure backend is stopped when all windows close
  stopBackend();
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

// Extra safety: stop backend on app quit signals
app.on('before-quit', stopBackend)
app.on('will-quit', stopBackend)
process.on('exit', stopBackend)
process.on('SIGINT', stopBackend)





