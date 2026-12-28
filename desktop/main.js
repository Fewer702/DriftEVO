// Opens the game in its own window. The game itself is the same index.html that runs in a browser.
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('path');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win;
  Menu.setApplicationMenu(null);
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    win = new BrowserWindow({ width: 1280, height: 760, minWidth: 720, minHeight: 540, title: 'DriftEVO', backgroundColor: '#3a2f86', icon: path.join(__dirname, 'icon.png'),
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
    win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', e => e.preventDefault());
    win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
    win.loadFile(path.join(__dirname, '..', 'index.html'));
  });
  app.on('window-all-closed', () => app.quit());
}
