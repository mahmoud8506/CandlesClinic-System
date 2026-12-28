// Electron shell for the Windows desktop app. It loads the same bundle as the web
// build — no business logic lives here.
const { app, BrowserWindow, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

// Remember the window size and position between launches.
const stateFile = () => path.join(app.getPath("userData"), "window-state.json");
function readState() {
  try { return JSON.parse(fs.readFileSync(stateFile(), "utf8")); } catch { return {}; }
}
function saveState(win) {
  if (win.isMinimized() || win.isFullScreen()) return;
  const b = win.getBounds();
  try { fs.writeFileSync(stateFile(), JSON.stringify(b)); } catch {}
}

const isDev = !app.isPackaged;

function createWindow() {
  const saved = readState();
  const win = new BrowserWindow({
    width: saved.width ?? 1440,
    height: saved.height ?? 900,
    x: saved.x,
    y: saved.y,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: "#FAF7F2",
    title: "Candles Appointment",
    icon: path.join(__dirname, "..", "assets", "icon.png"),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once("ready-to-show", () => win.show());
  win.on("close", () => saveState(win));
  win.loadFile(path.join(__dirname, "..", "dist", "index.html"));

  // External links open in the default browser, never inside the app window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

if (isDev) {
  app.setAppUserModelId("com.candlesclinic.system");
}
