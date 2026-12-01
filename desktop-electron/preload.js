const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('bg', {
  on: (ch, fn) => ipcRenderer.on(ch, (_e, v) => fn(v)),
  rects: r => ipcRenderer.send('rects', r),
  dragStart: off => ipcRenderer.send('drag-start', off),
  dragEnd: () => ipcRenderer.send('drag-end'),
  chatOpen: open => ipcRenderer.send('chat-open', open),
  ask: q => ipcRenderer.invoke('ask', q),
  openLink: url => ipcRenderer.send('open-link', url),
  activity: () => ipcRenderer.invoke('activity'),
  onStep: fn => { const h = (_e, v) => fn(v); ipcRenderer.on('step', h); return () => ipcRenderer.removeListener('step', h); }
});
