# Shadow Note

A personal note-taking app in the spirit of OneNote, for iPad and PC.

**Bags → book groups → books → coloured sections (each with a summary page and pinned links) → pages.**

- Endless pages with rule lines, grids and ghosted A4 sheets
- Type with the keyboard (Arabic and English lines align themselves) or write with Apple Pencil / a stylus
- Pens with pressure, highlighters, eraser, lasso, shapes, ruler
- Links that jump to an exact paragraph
- Installs as an app and works offline. Notes stay on your device (export a backup from File).

## Install
- **iPad:** open the site in Safari → Share → *Add to Home Screen*.
- **Windows:** open the site in Edge or Chrome → *Install app* (address bar or File › Install app).

## Source
The app is a single `index.html`. Its parts live in `src/` — edit them, then run `src/build.sh`.

## Sync between devices (your own server)
One computer keeps a copy of everything and passes changes between your devices.
Devices keep working offline and catch up when they reconnect. If two devices change
the same page while apart, the most recent save wins.

1. Install [Node.js](https://nodejs.org) (LTS) on the PC that will be the server.
2. Download this repo (Code → Download ZIP), open the `server` folder and double-click
   `start-server.bat`. It shows a **pairing code** and keeps your data in `server/shadow-data`.
3. Install [Tailscale](https://tailscale.com) on the PC and the iPad and sign in with the same
   account. On the PC run: `tailscale serve --bg 8787`. It prints an address like
   `https://my-pc.tailnet.ts.net`.
4. In Shadow Note on each device: Settings → Sync → paste the address and the pairing code → Connect.

Tailscale gives the server a real https address, which the installed app needs, and it works
at home and away. Keep the server window open while you want devices to sync.
