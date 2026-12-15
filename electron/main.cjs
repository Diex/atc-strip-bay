const { app, BrowserWindow, net, protocol, session, ipcMain } = require('electron');
const { stat, mkdtemp, rm } = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const scheme = 'strip-bay';
const hostname = 'app';
const startUrl = scheme + '://' + hostname + '/';
const root = path.join(__dirname, '..', 'build');
const smoke = process.argv.includes('--strip-bay-smoke');
let smokeDirectory;
const { createStore } = require('./store.cjs');

protocol.registerSchemesAsPrivileged([{
  scheme,
  privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true }
}]);

async function serveAsset(request) {
  if (request.method !== 'GET') return new Response(null, { status: 405 });
  try {
    const url = new URL(request.url);
    if (url.protocol !== scheme + ':' || url.host !== hostname) return new Response(null, { status: 404 });

    const pathname = decodeURIComponent(url.pathname);
    const target = path.resolve(root, pathname === '/' ? 'index.html' : '.' + pathname);
    const relative = path.relative(root, target);
    if (!relative || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
      return new Response(null, { status: 404 });
    }
    if (!(await stat(target)).isFile()) return new Response(null, { status: 404 });
    return await net.fetch(pathToFileURL(target).href);
  } catch {
    return new Response(null, { status: 404 });
  }
}

let window;
async function openWindow() {
  window = new BrowserWindow({
    title: 'Strip Bay',
    width: 1440, height: 960, minWidth: 360, minHeight: 500,
    backgroundColor: '#151b1d',
    show: false,
    autoHideMenuBar: true,
    webPreferences: { backgroundThrottling: !smoke, preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true }
  });
  const contents = window.webContents;
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event) => event.preventDefault());
  contents.on('will-attach-webview', (event) => event.preventDefault());
  window.once('ready-to-show', () => { if (!smoke) window.show(); });
  window.on('closed', () => { window = undefined; });
  await window.loadURL(startUrl);
  if (smoke) {
    const runSmoke = require('./smoke.cjs');
    await runSmoke(window);
    await rm(smokeDirectory, { recursive: true, force: true });
    app.exit(0);
  }
}

function reportFailure(error) {
  console.error(error);
  app.exit(1);
}

app.whenReady().then(async () => {
  if (smoke) smokeDirectory = await mkdtemp(path.join(require('node:os').tmpdir(), 'strip-bay-smoke-'));
  const store = createStore(path.join(smokeDirectory || app.getPath('userData'), 'board.json'), path.join(root, 'board.json'));
  function trusted(event) {
    if (event.sender !== window?.webContents || event.senderFrame !== window.webContents.mainFrame ||
        event.senderFrame.url !== startUrl) throw new Error('Origen no permitido.');
  }
  ipcMain.handle('board:load', event => { trusted(event); return store.load(); });
  ipcMain.handle('board:save', (event, board) => { trusted(event); return store.save(board); });
  protocol.handle(scheme, serveAsset);
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, respond) => respond(false));
  await openWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) void openWindow().catch(reportFailure);
  });
}).catch(reportFailure);

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

