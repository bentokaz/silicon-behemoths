// The desktop shell: one window showing the built game, which sits in ./game.
const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, session, shell } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')

const ROOT = path.join(__dirname, 'game')
// saves live in the browser storage of this address, so it must never change
const HOME = 'app://game/index.html'

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }])

/** The game's own files and nothing outside its folder. */
function serve(request) {
  const url = new URL(request.url)
  const file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)))
  if (url.host !== 'game' || !file.startsWith(ROOT + path.sep)) return new Response('Not found', { status: 404 })
  return net.fetch(pathToFileURL(file).toString())
}

/** Links leave for the player's own browser. */
function outside(url) {
  if (/^https:\/\//.test(url)) void shell.openExternal(url)
}

let win = null

function open() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 600,
    show: false,
    backgroundColor: '#0a0908',
    title: 'Silicon Behemoths',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      autoplayPolicy: 'no-user-gesture-required',
      spellcheck: false,
    },
  })
  win.once('ready-to-show', () => {
    win.maximize()
    win.show()
  })
  win.webContents.setWindowOpenHandler(({ url }) => (outside(url), { action: 'deny' }))
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('app://game/')) return
    e.preventDefault()
    outside(url)
  })
  win.webContents.on('before-input-event', (e, key) => {
    if (key.type !== 'keyDown') return
    if (key.key === 'F11' || (key.key === 'Enter' && key.alt)) {
      win.setFullScreen(!win.isFullScreen())
      e.preventDefault()
    }
  })

  // closing the window saves the company first, where the game would
  let leaving = false
  let asking = false
  win.on('close', (e) => {
    if (leaving) return
    e.preventDefault()
    if (asking) return
    asking = true
    const late = new Promise((done) => setTimeout(done, 8000, 'failed'))
    const asked = win.webContents.executeJavaScript('window.sbLeave ? window.sbLeave() : "idle"').catch(() => 'idle')
    void Promise.race([asked, late]).then((how) => {
      asking = false
      if (how === 'unsaved' || how === 'failed') {
        const pick = dialog.showMessageBoxSync(win, {
          type: 'warning',
          title: 'Silicon Behemoths',
          message: how === 'unsaved' ? 'Autosave is off.' : 'The game could not be saved.',
          detail: 'Anything you have done since your last save will be lost.',
          buttons: ['Keep playing', 'Quit anyway'],
          defaultId: 0,
          cancelId: 0,
          noLink: true,
        })
        if (pick === 0) return
      }
      leaving = true
      win.close()
    })
  })
  // a page that has died cannot be asked to save
  win.webContents.on('render-process-gone', () => {
    leaving = true
  })
  void win.loadURL(HOME)
}

// a second copy would fight the first one over the saves
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })
  ipcMain.on('quit', () => win?.close())
  app.on('window-all-closed', () => app.quit())
  void app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    protocol.handle('app', serve)
    const allowed = new Set(['fileSystem', 'fullscreen', 'clipboard-sanitized-write', 'pointerLock'])
    session.defaultSession.setPermissionRequestHandler((_, what, answer) => answer(allowed.has(what)))
    session.defaultSession.setPermissionCheckHandler((_, what) => allowed.has(what))
    open()
  })
}
