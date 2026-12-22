// DebianMya, variante Electron (Chromium embarqué).
// Raison d'être : comparer avec la variante Tauri/WebKitGTK sur les deux
// points qui coincent sous Linux, la vidéo de l'avatar Muse (saccades de
// rafraîchissement) et l'autorisation micro de l'appel vocal.
// Même périmètre : fenêtre muse.ai, session persistante, avatar de bureau
// transparent, tray, raccourci global Super+M. Aucun identifiant stocké
// par l'application, connexion par la page officielle uniquement.
const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  globalShortcut,
  ipcMain,
  nativeImage,
  session,
  shell,
} = require('electron');
const path = require('path');

let mainWindow = null;
let avatarWindow = null;
let tray = null;
let quitting = false;

const MUSE_ORIGIN = 'https://muse.ai';

function isMuseUrl(url) {
  try {
    return new URL(url).origin === MUSE_ORIGIN;
  } catch {
    return false;
  }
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

  // Liens externes : navigateur système, jamais une fenêtre Electron libre.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isMuseUrl(url)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Fermer masque dans le tray, comme la variante Tauri.
  mainWindow.on('close', (event) => {
    if (!quitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function createAvatarWindow() {
  avatarWindow = new BrowserWindow({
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

  // Menu clic droit natif : ouvrir, masquer, quitter.
  avatarWindow.webContents.on('context-menu', () => {
    Menu.buildFromTemplate([
      { label: 'Ouvrir le chat', click: showMain },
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

app.whenReady().then(() => {
  // Micro et caméra : autorisés uniquement depuis muse.ai, refusés
  // partout ailleurs. C'est le point qui coinçait en silence sous
  // WebKitGTK ; Chromium pose la demande proprement.
  const ses = session.fromPartition('persist:debianmya');
  ses.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const url = details.requestingUrl || webContents.getURL();
    const media = permission === 'media';
    console.log(`[DebianMya] permission ${permission} depuis ${url}`);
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
  });
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => {
  // L'application vit dans le tray ; on ne quitte que sur demande explicite.
});
