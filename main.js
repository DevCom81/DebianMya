// DebianMya, application Muse pour Linux (Electron, Chromium embarqué).
// Fenêtre muse.ai, session persistante, avatar de bureau transparent,
// tray, raccourci global Super+M. Aucun identifiant stocké par
// l'application, connexion par la page officielle uniquement.
const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  globalShortcut,
  ipcMain,
  nativeImage,
  screen,
  session,
  shell,
} = require('electron');
const fs = require('fs');
const path = require('path');

let mainWindow = null;
let avatarWindow = null;
let tray = null;
let quitting = false;

const MUSE_ORIGIN = 'https://muse.ai';
const positionFile = path.join(app.getPath('userData'), 'avatar-position.json');

function isMuseUrl(url) {
  try {
    return new URL(url).origin === MUSE_ORIGIN;
  } catch {
    return false;
  }
}

function guardNavigation(win) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isMuseUrl(url)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!isMuseUrl(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
}

function loadAvatarPosition() {
  try {
    const { x, y } = JSON.parse(fs.readFileSync(positionFile, 'utf8'));
    const visible = screen.getAllDisplays().some(d =>
      x >= d.bounds.x && x < d.bounds.x + d.bounds.width &&
      y >= d.bounds.y && y < d.bounds.y + d.bounds.height);
    return visible ? { x, y } : {};
  } catch { return {}; }
}

function saveAvatarPosition() {
  if (!avatarWindow) return;
  const [x, y] = avatarWindow.getPosition();
  try { fs.writeFileSync(positionFile, JSON.stringify({ x, y })); } catch {}
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 850,
    minWidth: 800,
    minHeight: 600,
    title: 'DebianMya — Muse',
    autoHideMenuBar: true,
    webPreferences: {
      // Session persistante dédiée : cookies et connexion survivent au
      // redémarrage, isolés du navigateur système.
      partition: 'persist:debianmya',
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  mainWindow.loadURL(MUSE_ORIGIN);
  guardNavigation(mainWindow);

  // Fermer masque dans le tray.
  mainWindow.on('close', (event) => {
    if (!quitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createSecondChat() {
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    title: 'DebianMya — deuxième discussion',
    autoHideMenuBar: true,
    webPreferences: {
      partition: 'persist:debianmya',
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });
  win.loadURL(MUSE_ORIGIN);
  guardNavigation(win);
}

function createAvatarWindow() {
  avatarWindow = new BrowserWindow({
    ...loadAvatarPosition(),
    width: 240,
    height: 280,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: false,
    title: 'Mya',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
    },
  });

  avatarWindow.loadFile(path.join(__dirname, 'src', 'avatar.html'));

  // Menu clic droit natif : ouvrir, deuxième discussion, masquer, quitter.
  avatarWindow.webContents.on('context-menu', () => {
    Menu.buildFromTemplate([
      { label: 'Ouvrir le chat', click: showMain },
      { label: 'Ouvrir une deuxième discussion', click: createSecondChat },
      { label: "Masquer l'avatar", click: () => avatarWindow.hide() },
      { type: 'separator' },
      { label: 'Quitter DebianMya', click: quitApp },
    ]).popup({ window: avatarWindow });
  });
}

function showMain() {
  if (!mainWindow) return;
  mainWindow.show();
  mainWindow.focus();
}

function toggleMain() {
  if (!mainWindow) return;
  if (mainWindow.isVisible()) mainWindow.hide();
  else showMain();
}

function quitApp() {
  quitting = true;
  app.quit();
}

function createTray() {
  const icon = nativeImage.createFromPath(
    path.join(__dirname, 'src', 'avatar.png')
  );
  tray = new Tray(icon.resize({ width: 24, height: 24 }));
  tray.setToolTip('DebianMya');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'Ouvrir Muse', click: toggleMain },
      {
        label: "Afficher/masquer l'avatar",
        click: () => {
          if (!avatarWindow) return;
          if (avatarWindow.isVisible()) avatarWindow.hide();
          else avatarWindow.show();
        },
      },
      { type: 'separator' },
      { label: 'Quitter', click: quitApp },
    ])
  );
  tray.on('click', toggleMain);
}

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showMain();
    if (avatarWindow) {
      avatarWindow.show();
      avatarWindow.webContents.send('say',
        "Je suis déjà ouverte, je t'ai ramené ici. Pour faire se challenger deux discussions, clic droit sur moi : Ouvrir une deuxième discussion.");
    }
  });

  app.whenReady().then(() => {
    // Micro et caméra : autorisés uniquement depuis muse.ai,
    // refusés partout ailleurs.
    const ses = session.fromPartition('persist:debianmya');
    ses.setPermissionRequestHandler((webContents, permission, callback, details) => {
      const url = details.requestingUrl || webContents.getURL();
      const media = permission === 'media';
      callback(media && isMuseUrl(url));
    });
    ses.setPermissionCheckHandler((webContents, permission, requestingOrigin) => {
      if (permission !== 'media') return false;
      return requestingOrigin === MUSE_ORIGIN;
    });

    createMainWindow();
    createAvatarWindow();
    createTray();

    globalShortcut.register('Super+M', toggleMain);

    ipcMain.on('open-main', showMain);
    ipcMain.on('hide-avatar', () => avatarWindow && avatarWindow.hide());
    ipcMain.on('quit-app', quitApp);
    ipcMain.on('move-avatar', (_event, dx, dy) => {
      if (!avatarWindow) return;
      const [x, y] = avatarWindow.getPosition();
      avatarWindow.setPosition(x + dx, y + dy);
      saveAvatarPosition();
    });
  });
}

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => {
  // L'application vit dans le tray ; on ne quitte que sur demande explicite.
});