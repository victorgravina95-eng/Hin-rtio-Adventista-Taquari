const { contextBridge, ipcRenderer, webUtils } = require('electron');
const path = require('path');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  platform: process.platform,
  getPathForFile: (file) => {
    try {
      if (webUtils && typeof webUtils.getPathForFile === 'function') {
        return webUtils.getPathForFile(file) || '';
      }
      return file?.path || '';
    } catch {
      return file?.path || '';
    }
  },
  dirname: (p) => (p ? path.dirname(p) : ''),
  openInLouvorJA: (payload) => ipcRenderer.invoke('open-in-louvor-ja', payload),
  selectAndScanFolder: (existingFolderPath) => ipcRenderer.invoke('select-and-scan-folder', existingFolderPath),
  selectHymnFiles: () => ipcRenderer.invoke('select-hymn-files'),
  getDisplays: () => ipcRenderer.invoke('get-displays'),
  openDevTools: () => ipcRenderer.invoke('open-dev-tools'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('download-update'),
  installUpdate: () => ipcRenderer.invoke('install-update'),
  onUpdateStatus: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, data) => callback(data);
    ipcRenderer.on('update-status', listener);
    return () => ipcRenderer.removeListener('update-status', listener);
  }
});
