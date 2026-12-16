// Static consistency checks: Android identity, Firebase config, assets, relative imports. Prints PASS/FAIL, never secrets.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PKG = 'in.bccbirpur.brilliantcoachingcentre', PROJECT = 'brilliant-coaching-centr-ef15b', LABEL = 'BCC';
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const app = J('app.json').expo, gs = J('google-services.json'), eas = J('eas.json');

ok(app.android?.package === PKG, `app.json android.package = ${PKG}`);
ok(app.name === LABEL, `app.json name (launcher label) = ${LABEL}`);
ok(app.extra?.centreName === 'BCC - Brilliant Coaching Centre', 'full store name in extra.centreName');
ok(app.android?.googleServicesFile === './google-services.json' && fs.existsSync(path.join(ROOT, 'google-services.json')), 'android.googleServicesFile points to an existing file');
ok(gs.project_info.project_id === PROJECT, `google-services project_id = ${PROJECT}`);
const cl = gs.client.filter(c => c.client_info.android_client_info.package_name === PKG);
ok(cl.length === 1, 'google-services has exactly one Android client for the approved package');
ok(gs.client.length === 1, 'google-services has no other client registrations');
ok(/^1:\d+:android:[0-9a-f]+$/.test(cl[0]?.client_info.mobilesdk_app_id ?? ''), 'mobilesdk_app_id looks like an Android app id');
ok(gs.project_info.project_number === cl[0]?.client_info.mobilesdk_app_id.split(':')[1], 'project number matches app id');
ok(gs.project_info.storage_bucket.startsWith(PROJECT), 'storage bucket belongs to the project');
console.log((cl[0]?.oauth_client ?? []).length === 0 ? 'INFO  oauth_client is empty: no SHA-1/SHA-256 registered for this Android app (see changelog, App Check)' : 'INFO  oauth_client entries present');
const plugins = app.plugins.map(p => (Array.isArray(p) ? p[0] : p));
for (const p of ['@react-native-firebase/app', '@react-native-firebase/auth', '@react-native-firebase/messaging', 'expo-router', 'expo-build-properties'])
  ok(plugins.includes(p), `plugin ${p} configured`);
ok(!JSON.stringify(eas).includes('bccbirpur'), 'eas.json contains no package override');
ok(!fs.existsSync(path.join(ROOT, 'android')) || fs.readFileSync(path.join(ROOT, 'android/app/build.gradle'), 'utf8').includes(PKG), 'no stale native android dir with another applicationId');

// forbidden/alternate package names anywhere in source
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['node_modules', '.expo', '.git'].includes(e.name)) continue; const p = path.join(d, e.name); e.isDirectory() ? walk(p, o) : o.push(p); } return o; };
const files = walk(ROOT);
const text = files.filter(f => /\.(ts|tsx|js|mjs|json|md)$/.test(f) && !f.includes('package-lock') && !f.endsWith('check-identity.mjs'));
const bad = text.filter(f => /bccbirpur\.mobile/.test(fs.readFileSync(f, 'utf8')));
ok(bad.length === 0, 'no occurrence of the rejected package in.bccbirpur.mobile' + (bad.length ? ': ' + bad.map(b => path.relative(ROOT, b)).join(', ') : ''));
const other = text.flatMap(f => (fs.readFileSync(f, 'utf8').match(/in\.bccbirpur\.[a-z]+/g) ?? []).map(m => [f, m])).filter(([, m]) => m !== PKG);
ok(other.length === 0, 'every in.bccbirpur.* reference equals the approved package');

// assets referenced from app.json
const refs = JSON.stringify(app).match(/\.\/assets\/[^"]+/g) ?? [];
for (const r of new Set(refs)) ok(fs.existsSync(path.join(ROOT, r)), `app.json asset exists: ${r}`);
// require()/import of relative files exist
const src = files.filter(f => /\.(ts|tsx)$/.test(f) && !f.includes('/node_modules/'));
let missing = [];
for (const f of src) for (const m of fs.readFileSync(f, 'utf8').matchAll(/(?:from|require\()\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
  const base = path.resolve(path.dirname(f), m[1]);
  const cand = [base, ...['.ts', '.tsx', '.js', '.json'].map(e => base + e), ...['index.ts', 'index.tsx'].map(e => path.join(base, e))];
  if (!cand.some(c => fs.existsSync(c) && fs.statSync(c).isFile())) missing.push(`${path.relative(ROOT, f)} -> ${m[1]}`);
}
ok(missing.length === 0, 'all relative imports/assets resolve' + (missing.length ? ': ' + missing.join('; ') : ''));
// firebase.ts must not hard-code keys
const fb = fs.readFileSync(path.join(ROOT, 'src/core/firebase.ts'), 'utf8');
ok(!/AIza[0-9A-Za-z_-]{20,}/.test(fb), 'src/core/firebase.ts has no hard-coded API key (read from google-services.json)');
ok(!/private_key|service_account|BEGIN PRIVATE KEY/.test(text.map(f => fs.readFileSync(f, 'utf8')).join('\n')), 'no private keys / service-account material in project');
console.log(fail ? `\n${fail} check(s) FAILED` : '\nAll identity/config checks passed'); process.exit(fail ? 1 : 0);
