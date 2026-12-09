#!/usr/bin/env node
/*
  Shadow Note sync server
  -----------------------
  Runs on one computer (your PC). It keeps a full copy of your notes in the
  "shadow-data" folder next to this file and passes every change to your other
  devices the moment they are online.

  Start:   double-click start-server.bat   (or: npm install && node shadow-sync.js)
  Options: PORT=8787  SHADOW_DATA=C:\path\to\folder

  Each device keeps working offline; changes are sent when it reconnects.
  If two devices edit the same page while apart, the most recent save wins.
*/
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
let WebSocketServer;
try { ({ WebSocketServer } = require('ws')); }
catch { console.error('\n  Missing a dependency. Run:  npm install\n'); process.exit(1); }

const PORT = +(process.env.PORT || 8787);
const DATA = path.resolve(process.env.SHADOW_DATA || path.join(__dirname, 'shadow-data'));
const KINDS = ['items', 'docs'];
for (const d of ['', 'items', 'docs', 'files']) fs.mkdirSync(path.join(DATA, d), { recursive: true });

/* ---------- config: pairing code + revision counter ---------- */
const cfgPath = path.join(DATA, 'config.json');
let cfg = {};
try { cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')); } catch {}
if (!cfg.code) cfg.code = `${crypto.randomInt(100000, 999999)}-${crypto.randomInt(100000, 999999)}`;
cfg.rev = cfg.rev || 0;
function writeAtomic(file, text) { const tmp = file + '.tmp'; fs.writeFileSync(tmp, text); fs.renameSync(tmp, file); }
let cfgT = null;
function saveCfg(now) { clearTimeout(cfgT); const w = () => writeAtomic(cfgPath, JSON.stringify(cfg, null, 2)); if (now) w(); else cfgT = setTimeout(w, 300); }
saveCfg(true);

/* ---------- index of what we store ---------- */
const safeId = id => typeof id === 'string' && /^[\w-]{1,60}$/.test(id);
const idx = { items: new Map(), docs: new Map(), files: new Map() };
for (const kind of KINDS) {
  for (const f of fs.readdirSync(path.join(DATA, kind))) {
    if (!f.endsWith('.json')) continue;
    try { const { rev, rec } = JSON.parse(fs.readFileSync(path.join(DATA, kind, f), 'utf8')); idx[kind].set(rec.id, { rev, updatedAt: +rec.updatedAt || 0, dev: rec.dev || '' }); cfg.rev = Math.max(cfg.rev, rev); }
    catch (e) { console.warn('Skipping unreadable file', kind, f); }
  }
}
for (const f of fs.readdirSync(path.join(DATA, 'files'))) {
  if (!f.endsWith('.json')) continue;
  try { const m = JSON.parse(fs.readFileSync(path.join(DATA, 'files', f), 'utf8')); idx.files.set(m.id, m); cfg.rev = Math.max(cfg.rev, m.rev); } catch {}
}

function newer(a, b) {
  if (!b) return true;
  const ua = +a.updatedAt || 0, ub = +b.updatedAt || 0;
  return ua > ub || (ua === ub && String(a.dev || '') > String(b.dev || ''));
}
function readRec(kind, id) { try { return JSON.parse(fs.readFileSync(path.join(DATA, kind, id + '.json'), 'utf8')).rec; } catch { return null; } }
function putRec(kind, rec) {
  if (!rec || !safeId(rec.id)) return 0;
  const cur = idx[kind].get(rec.id);
  if (cur && !newer(rec, cur)) return 0;
  const rev = ++cfg.rev;
  writeAtomic(path.join(DATA, kind, rec.id + '.json'), JSON.stringify({ rev, rec }));
  idx[kind].set(rec.id, { rev, updatedAt: +rec.updatedAt || 0, dev: rec.dev || '' });
  saveCfg();
  return rev;
}
function putFile(f) {
  if (!f || !safeId(f.id) || typeof f.data !== 'string' || idx.files.has(f.id)) return null;
  const buf = Buffer.from(f.data, 'base64');
  const rev = ++cfg.rev;
  fs.writeFileSync(path.join(DATA, 'files', f.id + '.bin'), buf);
  const meta = { id: f.id, name: String(f.name || 'file').slice(0, 200), type: String(f.type || 'application/octet-stream').slice(0, 80), size: buf.length, rev };
  writeAtomic(path.join(DATA, 'files', f.id + '.json'), JSON.stringify(meta));
  idx.files.set(f.id, meta);
  saveCfg();
  return meta;
}
const fileMeta = m => ({ id: m.id, name: m.name, type: m.type, size: m.size });

/* ---------- websocket protocol ---------- */
const send = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
function sendSince(ws, since) {
  // stream everything newer than `since` in batches, then say welcome
  let batch = { t: 'batch', items: [], docs: [], files: [] }, size = 0;
  const flush = () => { if (batch.items.length || batch.docs.length || batch.files.length) send(ws, batch); batch = { t: 'batch', items: [], docs: [], files: [] }; size = 0; };
  for (const kind of KINDS) {
    for (const [id, m] of idx[kind]) {
      if (m.rev <= since) continue;
      const rec = readRec(kind, id); if (!rec) continue;
      batch[kind].push(rec); size += kind === 'docs' ? 2 : 1;
      if (size >= 120) flush();
    }
  }
  for (const m of idx.files.values()) if (m.rev > since) batch.files.push(fileMeta(m));
  flush();
  send(ws, { t: 'welcome', rev: cfg.rev });
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(`<!doctype html><meta name=viewport content="width=device-width"><title>Shadow Note sync</title>
<body style="font:16px system-ui;background:#0b0b0d;color:#eee;padding:24px">
<h2>Shadow Note sync server is running</h2>
<p>${idx.items.size} items, ${idx.docs.size} pages, ${idx.files.size} files stored.</p>
<p>${wss ? wss.clients.size : 0} device(s) connected.</p>
<p style="color:#999">Enter this server's address and the pairing code in Shadow Note → Settings → Sync.</p></body>`);
});
const wss = new WebSocketServer({ server, maxPayload: 300 * 1024 * 1024 });

wss.on('connection', (ws, req) => {
  ws.authed = false; ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!ws.authed) {
      if (m.t === 'hello' && m.code === cfg.code) {
        ws.authed = true; ws.dev = String(m.dev || '?');
        console.log(`[${new Date().toLocaleTimeString()}] device connected (${ws.dev})`);
        sendSince(ws, +m.since || 0);
      } else { send(ws, { t: 'error', msg: 'Wrong pairing code' }); setTimeout(() => ws.close(), 200); }
      return;
    }
    if (m.t === 'push') {
      const acc = { items: [], docs: [] }, done = { items: [], docs: [], files: [] }, newerOnServer = { items: [], docs: [] }, files = [];
      for (const kind of KINDS) for (const rec of (m[kind] || [])) {
        if (!rec || !safeId(rec.id)) continue;
        done[kind].push(rec.id);
        if (putRec(kind, rec)) acc[kind].push(rec);
        else { const cur = readRec(kind, rec.id); if (cur) newerOnServer[kind].push(cur); }
      }
      for (const f of (m.files || [])) {
        if (!f || !safeId(f.id)) continue;
        done.files.push(f.id);
        const meta = putFile(f); if (meta) files.push(fileMeta(meta));
      }
      send(ws, { t: 'ack', done, newer: newerOnServer, rev: cfg.rev });
      if (acc.items.length || acc.docs.length || files.length) {
        const out = { t: 'changes', items: acc.items, docs: acc.docs, files, rev: cfg.rev };
        for (const c of wss.clients) if (c !== ws && c.authed) send(c, out);
        console.log(`[${new Date().toLocaleTimeString()}] ${ws.dev}: ${acc.items.length} items, ${acc.docs.length} pages, ${files.length} files`);
      }
    } else if (m.t === 'getfile' && safeId(m.id) && idx.files.has(m.id)) {
      try { const meta = idx.files.get(m.id); send(ws, { t: 'file', ...fileMeta(meta), data: fs.readFileSync(path.join(DATA, 'files', m.id + '.bin')).toString('base64') }); } catch {}
    }
  });
  ws.on('close', () => { if (ws.authed) console.log(`[${new Date().toLocaleTimeString()}] device left (${ws.dev})`); });
});
setInterval(() => { for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; try { c.ping(); } catch {} } }, 30000);

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`\n  Port ${PORT} is already in use - the server is probably already running in another window.\n  Close the other window, or keep using it.\n`);
  else console.error('\n  Could not start the server:', e.message, '\n');
  process.exit(1);
});
server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  console.log(`
  ┌───────────────────────────────────────────────────────────┐
     Shadow Note sync server
     Pairing code:  ${cfg.code}
     Data folder:   ${DATA}
     Port:          ${PORT}   (local: ${ips.join(', ') || 'none'})
  └───────────────────────────────────────────────────────────┘
  For the installed app (https), share this port with Tailscale:
     tailscale serve --bg ${PORT}
  then use the https://<this-pc>.<tailnet>.ts.net address in Settings → Sync.
  Keep this window open. Press Ctrl+C to stop.
`);
});
