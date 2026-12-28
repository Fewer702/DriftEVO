// Opens the game in its own window, after checking GitHub for a newer version. The game itself is the same index.html that runs in a browser.
const { app, BrowserWindow, Menu, shell, net, dialog } = require('electron');
const path = require('path'), { update, REPO } = require('./updater');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let win;
  Menu.setApplicationMenu(null);
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(async () => {
    win = new BrowserWindow({ width: 1280, height: 760, minWidth: 720, minHeight: 540, title: 'DriftEVO', backgroundColor: '#3a2f86', icon: path.join(__dirname, 'icon.png'),
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
    win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', e => e.preventDefault());
    win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
    await win.loadFile(path.join(__dirname, 'splash.html'));
    const tell = (text, part) => { if (!win.isDestroyed()) win.webContents.executeJavaScript(`show(${JSON.stringify(text)}, ${Number(part)})`).catch(() => {}); };
    const got = await update({ bundled: path.join(__dirname, '..'), store: path.join(app.getPath('userData'), 'game'), fetcher: (u, o) => net.fetch(u, o), tell });
    if (win.isDestroyed()) return;
    await win.loadFile(path.join(got.dir, 'index.html'));
    if (got.needsApp) dialog.showMessageBox(win, { type: 'info', message: 'A new DriftEVO app is out', detail: 'This version still works. Download the new app to get the latest update.', buttons: ['Open download page', 'Later'], cancelId: 1 }).then(r => { if (r.response === 0) shell.openExternal(`https://github.com/${REPO}`); });
  });
  app.on('window-all-closed', () => app.quit());
}
