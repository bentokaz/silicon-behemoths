// Tells the game it is running as a desktop app. Nothing else of the system is handed to the page.
const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('sbDesktop', { quit: () => ipcRenderer.send('quit') })
