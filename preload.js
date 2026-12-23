const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('debianmya', {
  openMain: () => ipcRenderer.send('open-main'),
  hideAvatar: () => ipcRenderer.send('hide-avatar'),
  quit: () => ipcRenderer.send('quit-app'),
  moveAvatar: (dx, dy) => ipcRenderer.send('move-avatar', dx, dy),
  onSay: (callback) => ipcRenderer.on('say', (_event, text) => callback(text)),
});
