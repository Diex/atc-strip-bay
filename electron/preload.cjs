const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('boardStorage', {
  load: () => ipcRenderer.invoke('board:load'),
  save: (board) => ipcRenderer.invoke('board:save', board)
});
