const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

const LIVE_URL = 'https://mobile-shop-inventory-management-system.onrender.com';

function createWindow() {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    title: 'A2S Communications',
    icon: path.join(__dirname, 'icon.ico'),
    backgroundColor: '#0A192F',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.loadURL(LIVE_URL);
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
