const { app, BrowserWindow, ipcMain, shell, dialog, Menu, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

let autoUpdater = null;
try {
  ({ autoUpdater } = require('electron-updater'));
} catch {
  autoUpdater = null;
}

// Garante instância única do aplicativo Windows
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

// Remove barra de menu padrão antes de criar a janela (acelera inicialização)
Menu.setApplicationMenu(null);

let mainWindow = null;
let cachedLouvorExe = undefined;
let updateCheckInterval = null;

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000; // Verifica a cada 30 minutos enquanto aberto

function sendUpdateStatus(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update-status', {
      currentVersion: app.getVersion(),
      ...payload
    });
  }
}

function setupAutoUpdater() {
  if (!autoUpdater) return;

  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false; // Nunca instala sem a confirmacao explicita do usuario.

  autoUpdater.on('checking-for-update', () => {
    sendUpdateStatus({ status: 'checking', message: 'Verificando atualizações no GitHub Releases...' });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateStatus({
      status: 'available',
      version: info?.version || '',
      releaseNotes: typeof info?.releaseNotes === 'string' ? info.releaseNotes : '',
      message: `Nova versão ${info?.version || ''} disponível para download.`
    });
  });

  autoUpdater.on('update-not-available', (info) => {
    sendUpdateStatus({
      status: 'up-to-date',
      version: info?.version || app.getVersion(),
      message: 'O aplicativo já está na versão mais recente.'
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    sendUpdateStatus({
      status: 'downloading',
      percent: Math.round(progress?.percent || 0),
      message: `Baixando atualização: ${Math.round(progress?.percent || 0)}%`
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateStatus({
      status: 'downloaded',
      version: info?.version || '',
      message: `Atualização ${info?.version || ''} pronta para instalar (configurações e músicas serão preservadas).`
    });
  });

  autoUpdater.on('error', (err) => {
    const rawMsg = err?.message || String(err || '');
    const friendly = !app.isPackaged
      ? 'Atualização automática ativa apenas na versão instalada (.exe) publicada no GitHub Releases.'
      : `Não foi possível verificar atualizações: ${rawMsg}`;
    sendUpdateStatus({
      status: 'error',
      message: friendly
    });
  });
}

async function triggerUpdateCheck(manual = false) {
  if (!autoUpdater) {
    if (manual) {
      sendUpdateStatus({
        status: 'error',
        message: 'Módulo electron-updater não instalado. Execute npm install antes de compilar.'
      });
    }
    return { ok: false, reason: 'no-updater' };
  }
  if (!app.isPackaged) {
    if (manual) {
      sendUpdateStatus({
        status: 'dev-mode',
        message: 'Modo de desenvolvimento: compile o .exe e publique no GitHub Releases para atualizar.'
      });
    }
    return { ok: false, reason: 'not-packaged' };
  }
  try {
    await autoUpdater.checkForUpdates();
    return { ok: true };
  } catch (err) {
    if (manual) {
      sendUpdateStatus({ status: 'error', message: err?.message || String(err) });
    }
    return { ok: false, error: err?.message || String(err) };
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: 'Hinário Adventista Taquari',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    backgroundColor: '#f4f6f8',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false,
      backgroundThrottling: false
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.webContents.once('did-finish-load', () => {
    setTimeout(() => {
      triggerUpdateCheck(false);
    }, 2500);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isMaximized()) mainWindow.maximize();
    mainWindow.focus();
  }
});

/**
 * Localiza o executável do Louvor JA no Windows (com cache em memória)
 */
function findLouvorJAExecutable() {
  if (cachedLouvorExe !== undefined) return cachedLouvorExe;

  const candidates = [
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Louvor JA', 'LouvorJA.exe'),
    path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'Louvor JA', 'Louvor JA.exe'),
    path.join(process.env['ProgramFiles'] || 'C:\\Program Files', 'Louvor JA', 'LouvorJA.exe'),
    path.join(process.env['ProgramFiles'] || 'C:\\Program Files', 'Louvor JA', 'Louvor JA.exe'),
    path.join(process.env['LOCALAPPDATA'] || '', 'Programs', 'Louvor JA', 'LouvorJA.exe'),
    path.join(process.env['LOCALAPPDATA'] || '', 'Louvor JA', 'LouvorJA.exe'),
    'C:\\LouvorJA\\LouvorJA.exe',
    'C:\\Louvor JA\\LouvorJA.exe'
  ];

  for (const exePath of candidates) {
    if (exePath && fs.existsSync(exePath)) {
      cachedLouvorExe = exePath;
      return exePath;
    }
  }
  cachedLouvorExe = null;
  return null;
}

/**
 * Abre o hino EXCLUSIVAMENTE no programa associado do Windows (Louvor JA).
 */
ipcMain.handle('open-in-louvor-ja', async (_event, payload) => {
  try {
    let targetPath = payload?.filePath || '';

    if (!targetPath || !fs.existsSync(targetPath)) {
      if (payload?.bytes && payload?.name) {
        const tempDir = path.join(os.tmpdir(), 'HinarioAdventistaTaquari');
        fs.mkdirSync(tempDir, { recursive: true });
        targetPath = path.join(tempDir, payload.name);
        fs.writeFileSync(targetPath, Buffer.from(payload.bytes));
      }
    }

    if (!targetPath || !fs.existsSync(targetPath)) {
      return { ok: false, error: 'Arquivo do hino não encontrado no disco.' };
    }

    const shellError = await shell.openPath(targetPath);
    if (!shellError) {
      return { ok: true, method: 'shell.openPath', path: targetPath };
    }

    const louvorExe = findLouvorJAExecutable();
    if (louvorExe) {
      execFile(louvorExe, [targetPath], { detached: true, stdio: 'ignore' }).unref();
      return { ok: true, method: 'direct-exe', path: targetPath };
    }

    return { ok: false, error: shellError };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
});

/**
 * Escaneamento ultrarrápido de pasta (lê apenas nomes e caminhos, sem renomear nada)
 */
const SUPPORTED_RE = /\.(slja|mp3|mp4|wav|ogg|m4a|pdf|txt|md|jpg|jpeg|png|webp)$/i;

function scanDirRecursive(dirPath, rootDir, out = [], scanInfo = { skippedDirectories: 0 }) {
  // Uma subpasta sem permissão não deve interromper a leitura do restante da biblioteca.
  let entries;
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch (err) {
    scanInfo.skippedDirectories++;
    console.warn('Pasta ignorada durante a leitura:', dirPath, err?.message || err);
    return out;
  }

  for (const entry of entries) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      scanDirRecursive(full, rootDir, out, scanInfo);
    } else if (entry.isFile() && SUPPORTED_RE.test(entry.name)) {
      try {
        const rel = path.relative(rootDir, full).replace(/\\/g, '/');
        const stat = fs.statSync(full);
        out.push({
          name: entry.name,
          diskPath: full,
          relativePath: rel,
          lastModified: stat.mtimeMs || Date.now()
        });
      } catch (err) {
        console.warn('Arquivo ignorado durante a leitura:', full, err?.message || err);
      }
    }
  }
  return out;
}

ipcMain.handle('select-and-scan-folder', async (_event, existingFolderPath) => {
  // Quando recebe um caminho salvo, apenas reexamina essa pasta. Nunca abre
  // o seletor do Windows durante uma atualização da lista.
  if (existingFolderPath) {
    if (!fs.existsSync(existingFolderPath) || !fs.statSync(existingFolderPath).isDirectory()) {
      return { canceled: false, invalidPath: true, folderPath: existingFolderPath, files: [] };
    }
    const scanInfo = { skippedDirectories: 0 };
    const files = scanDirRecursive(existingFolderPath, existingFolderPath, [], scanInfo);
    return {
      canceled: false,
      folderPath: existingFolderPath,
      folderName: path.basename(existingFolderPath),
      files,
      skippedDirectories: scanInfo.skippedDirectories
    };
  }

  let folderPath = '';
  if (!folderPath) {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Selecione a pasta dos hinos',
      properties: ['openDirectory']
    });
    if (res.canceled || !res.filePaths.length) {
      return { canceled: true };
    }
    folderPath = res.filePaths[0];
  }

  const scanInfo = { skippedDirectories: 0 };
  const files = scanDirRecursive(folderPath, folderPath, [], scanInfo);
  return {
    canceled: false,
    folderPath,
    folderName: path.basename(folderPath),
    files,
    skippedDirectories: scanInfo.skippedDirectories
  };
});

ipcMain.handle('open-dev-tools', () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
    return { ok: true };
  }
  return { ok: false };
});

ipcMain.handle('get-displays', () => {
  const primary = screen.getPrimaryDisplay();
  return screen.getAllDisplays().map((display, index) => ({
    id: display.id,
    label: display.label || `Monitor ${index + 1}`,
    bounds: display.bounds,
    workArea: display.workArea,
    size: { width: display.size.width, height: display.size.height },
    isPrimary: display.id === primary.id
  }));
});

ipcMain.handle('select-hymn-files', async () => {
  const res = await dialog.showOpenDialog(mainWindow, {
    title: 'Selecione um ou mais hinos',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Hinos e Mídias', extensions: ['slja', 'mp3', 'mp4', 'wav', 'ogg', 'm4a', 'pdf', 'txt', 'md', 'jpg', 'jpeg', 'png', 'webp'] },
      { name: 'Todos os arquivos', extensions: ['*'] }
    ]
  });
  if (res.canceled || !res.filePaths.length) {
    return { canceled: true };
  }
  const files = res.filePaths.map(full => ({
    name: path.basename(full),
    diskPath: full,
    relativePath: path.basename(full),
    lastModified: Date.now()
  }));
  return { canceled: false, files };
});

// IPCs de atualização automática via GitHub Releases
ipcMain.handle('get-app-version', () => app.getVersion());
ipcMain.handle('check-for-updates', () => triggerUpdateCheck(true));
ipcMain.handle('download-update', async () => {
  if (!autoUpdater || !app.isPackaged) return { ok: false };
  try {
    await autoUpdater.downloadUpdate();
    return { ok: true };
  } catch (err) {
    sendUpdateStatus({ status: 'error', message: err?.message || String(err) });
    return { ok: false, error: err?.message || String(err) };
  }
});
ipcMain.handle('install-update', () => {
  if (!autoUpdater || !app.isPackaged) return;
  setImmediate(() => {
    autoUpdater.quitAndInstall(false, true);
  });
});

app.whenReady().then(() => {
  setupAutoUpdater();
  createMainWindow();

  updateCheckInterval = setInterval(() => {
    triggerUpdateCheck(false);
  }, UPDATE_CHECK_INTERVAL_MS);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('before-quit', () => {
  if (updateCheckInterval) clearInterval(updateCheckInterval);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
