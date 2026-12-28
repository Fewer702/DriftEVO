// In the Windows app, looks for a new version every two minutes and offers it once a stage is over.
// Nothing here runs in a browser: a web page is already the newest version when it loads.
{
const BASE = 'https://raw.githubusercontent.com/Fewer702/DriftEVO', BRANCHES = ['main', 'drift-game'], EVERY = 2 * 60 * 1000;
const app = window.driftApp, inApp = !!app || (/Electron/.test(navigator.userAgent) && location.protocol === 'file:'), level = app?.level || 1;
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const box = document.getElementById('update'); let ready = null, hidden = false, busy = false;
const draw = () => { box.hidden = !ready || hidden; if (!ready) return;
  // Version 1.2.0 of the app can't restart the game by itself, so there the button closes it and the next start installs the update.
  box.querySelector('p').textContent = app ? `Version ${ready} is ready. It takes a few seconds, and your progress is kept.` : `Version ${ready} is ready. It installs the next time you open the game.`; box.querySelector('.go').textContent = app ? 'Update now' : 'Close the game'; };
async function check() {
  if (!inApp || busy) return; busy = true;
  try {
    const found = await Promise.all(BRANCHES.map(b => fetch(`${BASE}/${b}/version.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null).catch(() => null)));
    for (const m of found) if (m && /^\d+\.\d+\.\d+$/.test(m.version) && (m.app || 1) <= level && newer(m.version, ready || DE.VERSION)) { ready = m.version; hidden = false; }
  } finally { busy = false; draw(); }
}
box.querySelector('.go').onclick = () => { if (app) { box.querySelector('.go').disabled = true; app.update(); } else window.close(); };
box.querySelector('.later').onclick = () => { hidden = true; draw(); };
if (inApp) { setInterval(check, EVERY); check(); }
// Called when a stage is finished: brings the prompt back if it was put off earlier.
DE.updates = { check, remind() { hidden = false; draw(); } };
}
