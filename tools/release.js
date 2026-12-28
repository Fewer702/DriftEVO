// node tools/release.js 1.2.1 : stamps a version and lists every game file with its checksum.
// Commit and push afterwards. Installed copies of the game pick it up the next time they open.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), root = path.join(__dirname, '..'), v = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(v || '')) { console.error('Give a version, such as: node tools/release.js 1.2.1'); process.exit(1); }
fs.writeFileSync(path.join(root, 'js/version.js'), `globalThis.DE = globalThis.DE || {};\nDE.VERSION = '${v}';\n`);
for (const f of ['package.json', 'package-lock.json']) { const p = path.join(root, f), j = JSON.parse(fs.readFileSync(p, 'utf8')); j.version = v; if (j.packages) j.packages[''].version = v; fs.writeFileSync(p, JSON.stringify(j, null, 2) + '\n'); }
const files = {}, add = f => { let b = fs.readFileSync(path.join(root, f)); if (!/\.(woff2|png)$/.test(f)) b = Buffer.from(b.toString('utf8').replace(/\r\n/g, '\n')); files[f] = crypto.createHash('sha256').update(b).digest('hex'); }; // GitHub serves text with plain line endings
['index.html', 'style.css'].forEach(add); for (const d of ['js', 'lib', 'fonts']) for (const f of fs.readdirSync(path.join(root, d)).sort()) add(`${d}/${f}`);
fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ version: v, app: 1, files }, null, 1) + '\n'); console.log(`Version ${v}, ${Object.keys(files).length} files`);
