/**
 * Electron shell.
 *
 * Only this file may touch the operating system. The window it creates has no
 * Node access, no remote content and a single allowed origin; every navigation,
 * popup and permission request is decided here instead of being left to the
 * page.
 */

const { app, BrowserWindow, Tray, Menu, shell, nativeImage, session } = require("electron");
const path = require("path");
const fs = require("fs");

const APP_ID = "com.corc.stopletters";
const APP_URL = "file://" + path.join(__dirname, "index.html");
const PACKAGED = app.isPackaged;

// The page only ever needs to raise a desktop notification.
const ALLOWED_PERMISSIONS = new Set(["notifications"]);

let win = null;
let tray = null;
let quitting = false;

// The one window that is allowed to show the app itself. Popups are not in it.
const appWindows = new Set();

// Runs the renderer inside the OS sandbox.
app.enableSandbox();

function isAppUrl(url) {
  return typeof url === "string" && url.split("#")[0] === APP_URL;
}

/**
 * Where a web contents may go: the app window may only show the app itself,
 * and any window may show an in-memory blob (a letter or a report attachment).
 * Everything else is refused and, if it is a web address, handed to the
 * browser instead.
 */
function isAllowedNavigation(contents, url) {
  if (typeof url !== "string") return false;
  if (url.startsWith("blob:")) return true;
  return appWindows.has(contents) && isAppUrl(url);
}

function openExternally(url) {
  if (/^https?:\/\//i.test(url)) shell.openExternal(url);
}

/** Preferences for any window this app creates, including popups. */
function windowPreferences(extra) {
  return Object.assign(
    {
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: false,
      nodeIntegrationInWorker: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      navigateOnDragDrop: false,
      devTools: !PACKAGED
    },
    extra || {}
  );
}

/**
 * Applies the navigation, popup and permission rules to a web contents.
 * Every window goes through here, so a popup cannot widen them.
 */
function guardWebContents(contents) {
  contents.on("will-navigate", (event, url) => {
    if (isAllowedNavigation(contents, url)) return;
    event.preventDefault();
    openExternally(url);
  });

  contents.on("will-redirect", (event, url) => {
    if (isAllowedNavigation(contents, url)) return;
    event.preventDefault();
    openExternally(url);
  });

  contents.on("will-attach-webview", (event) => {
    event.preventDefault();
  });

  contents.setWindowOpenHandler(({ url }) => {
    // Letters and report attachments are opened from an in-memory blob only.
    if (url.startsWith("blob:")) {
      return { action: "allow", overrideBrowserWindowOptions: { webPreferences: windowPreferences() } };
    }
    openExternally(url);
    return { action: "deny" };
  });
}

function hardenSession(ses) {
  ses.setPermissionRequestHandler((contents, permission, callback) => {
    callback(ALLOWED_PERMISSIONS.has(permission));
  });
  ses.setPermissionCheckHandler((contents, permission) => ALLOWED_PERMISSIONS.has(permission));
}

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function createWindow(startHidden) {
  win = new BrowserWindow({
    width: 1000,
    height: 800,
    show: !startHidden,
    autoHideMenuBar: true,
    icon: path.join(__dirname, "icon.png"),
    webPreferences: windowPreferences({ preload: path.join(__dirname, "preload.js") })
  });
  appWindows.add(win.webContents);
  win.on("closed", () => appWindows.delete(win.webContents));
  win.loadFile(path.join(__dirname, "index.html"));

  // The close button hides the window to the tray so alerts keep working.
  win.on("close", (event) => {
    if (!quitting) {
      event.preventDefault();
      win.hide();
    }
  });
}

function buildTrayMenu() {
  const autoStart = app.getLoginItemSettings().openAtLogin;
  return Menu.buildFromTemplate([
    { label: "فتح البرنامج", click: showWindow },
    {
      label: "تشغيل مع بدء النظام",
      type: "checkbox",
      checked: autoStart,
      click: (item) => {
        app.setLoginItemSettings({ openAtLogin: item.checked, args: ["--hidden"] });
      }
    },
    { type: "separator" },
    {
      label: "إنهاء",
      click: () => {
        quitting = true;
        app.quit();
      }
    }
  ]);
}

function createTray() {
  const image = nativeImage.createFromPath(path.join(__dirname, "icon.png")).resize({ width: 18, height: 18 });
  tray = new Tray(image);
  tray.setToolTip("متابعة جوابات التوقف");
  tray.setContextMenu(buildTrayMenu());
  tray.on("click", showWindow);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", showWindow);
  app.setAppUserModelId(APP_ID);

  // Every web contents, including any popup, is created through this hook.
  app.on("web-contents-created", (event, contents) => guardWebContents(contents));

  app.whenReady().then(() => {
    hardenSession(session.defaultSession);

    const startHidden = process.argv.includes("--hidden");

    // First run only: turn on launch at login (it can be turned off from the tray).
    const flag = path.join(app.getPath("userData"), "first-run-done");
    if (PACKAGED && !fs.existsSync(flag)) {
      app.setLoginItemSettings({ openAtLogin: true, args: ["--hidden"] });
      try {
        fs.writeFileSync(flag, "1");
      } catch (err) {
        // Not being able to record the flag only means it is asked again.
      }
    }

    createWindow(startHidden);
    createTray();
    app.on("activate", showWindow);
  });

  app.on("before-quit", () => {
    quitting = true;
  });
  app.on("window-all-closed", () => {
    // Keep running in the background so the tray and alerts stay available.
  });
}
