// Opens Tadashi in his own window
const { app, BrowserWindow, Menu } = require("electron");
const path = require("path");
if (!app.requestSingleInstanceLock()) app.quit();
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({ width: 1200, height: 800, backgroundColor: "#03080f", title: "Tadashi" });
  win.loadFile(path.join(__dirname, "..", "app", "index.html"));
});
app.on("window-all-closed", () => app.quit());
