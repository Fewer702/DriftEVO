// Looks for newer game files on GitHub and keeps a verified copy next to the player's settings.
// version.json lists every file with its SHA-256. A new version is only used once every file matches.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const REPO = 'Fewer702/DriftEVO', BRANCHES = ['main', 'drift-game'], APP = 1; // APP goes up when an update needs a new .exe
const SAFE = /^(?!.*\.\.)[\w-][\w./-]*\.(html|css|js|json|woff2|txt|png)$/, sha = b => crypto.createHash('sha256').update(b).digest('hex');
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const valid = m => m && /^\d+\.\d+\.\d+$/.test(m.version) && m.files && m.files['index.html'] && Object.entries(m.files).every(([f, h]) => SAFE.test(f) && /^[0-9a-f]{64}$/.test(h));
const readJson = f => { try { const m = JSON.parse(fs.readFileSync(f, 'utf8')); return valid(m) ? m : null; } catch { return null; } };
const intact = (dir, m) => { try { return Object.entries(m.files).every(([f, h]) => sha(fs.readFileSync(path.join(dir, f))) === h); } catch { return false; } };

async function get(fetcher, url, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetcher(url, { signal: c.signal, cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); return Buffer.from(await r.arrayBuffer()); } finally { clearTimeout(t); }
}
// Returns { dir, version, updated, needsApp }. Any failure falls back to the newest copy already on this computer.
async function update({ bundled, store, fetcher, base = `https://raw.githubusercontent.com/${REPO}`, tell = () => {} }) {
  let best = { dir: bundled, m: readJson(path.join(bundled, 'version.json')) || { version: '0.0.0', files: {} } }, needsApp = false, updated = false;
  try { for (const v of fs.readdirSync(store)) { const dir = path.join(store, v), m = readJson(path.join(dir, 'version.json')); if (m && m.version === v && newer(v, best.m.version) && intact(dir, m)) best = { dir, m }; } } catch {}
  try {
    tell('Looking for updates', 0);
    const found = (await Promise.all(BRANCHES.map(async b => { try { const m = JSON.parse((await get(fetcher, `${base}/${b}/version.json?t=${Date.now()}`, 5000)).toString()); return valid(m) ? { b, m } : null; } catch { return null; } }))).filter(Boolean).sort((a, b) => newer(a.m.version, b.m.version) ? -1 : 1);
    const top = found.find(f => (f.m.app || 1) <= APP); needsApp = !!found[0] && (found[0].m.app || 1) > APP && newer(found[0].m.version, best.m.version);
    if (top && newer(top.m.version, best.m.version)) {
      const { b, m } = top, dir = path.join(store, m.version), tmp = dir + '.part', list = Object.entries(m.files); let n = 0;
      fs.rmSync(tmp, { recursive: true, force: true });
      const one = async ([f, h]) => {
        let data = null; if (best.m.files[f] === h) try { const d = fs.readFileSync(path.join(best.dir, f)); if (sha(d) === h) data = d; } catch {} // unchanged files are copied, not downloaded
        if (!data) { data = await get(fetcher, `${base}/${b}/${f}?v=${m.version}`, 30000); if (sha(data) !== h) throw new Error('Checksum does not match: ' + f); }
        const to = path.join(tmp, f); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, data); tell(`Getting version ${m.version}`, ++n / list.length);
      };
      for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(one));
      fs.writeFileSync(path.join(tmp, 'version.json'), JSON.stringify(m)); fs.rmSync(dir, { recursive: true, force: true }); fs.renameSync(tmp, dir); best = { dir, m }; updated = true;
    }
  } catch (e) { console.error('Update skipped:', e.message); }
  try { for (const v of fs.readdirSync(store)) if (path.join(store, v) !== best.dir) fs.rmSync(path.join(store, v), { recursive: true, force: true }); } catch {}
  return { dir: best.dir, version: best.m.version, updated, needsApp };
}
module.exports = { update, newer, REPO };
