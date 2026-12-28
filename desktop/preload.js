// The one thing the game may ask the app to do: install the update it found and reopen.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('driftApp', { level: 1, update: () => ipcRenderer.send('update') });
