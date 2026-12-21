/**
 * Preload bridge.
 *
 * The renderer runs with context isolation and no Node access. This is the
 * whole surface it gets: read-only facts about the shell, frozen so the page
 * cannot swap or extend it. No file system, no child process, no IPC channel
 * is exposed because the app does not need one.
 */

const { contextBridge } = require("electron");

const appInfo = Object.freeze({
  isDesktop: true,
  platform: process.platform,
  versions: Object.freeze({
    electron: process.versions.electron,
    chrome: process.versions.chrome
  })
});

contextBridge.exposeInMainWorld("stopLetters", appInfo);
