// Customizes the Android project that `npx cap add android` generates: version numbers, icon and colors.
// Usage: node apply-native.js <versionCode> <versionName>
const fs = require('fs'), path = require('path');
const [vc = '1', vn = '1.0'] = process.argv.slice(2);
const A = path.join(__dirname, 'android', 'app'), SRC = path.join(A, 'src', 'main'), res = path.join(SRC, 'res');
const must = (cond, msg) => { if (!cond) { console.error('apply-native: ' + msg); process.exit(1); } };

// 1. Version
const bg = path.join(A, 'build.gradle');
let g = fs.readFileSync(bg, 'utf8');
must(/versionCode \d+/.test(g), 'versionCode not found');
g = g.replace(/versionCode \d+/, 'versionCode ' + parseInt(vc, 10)).replace(/versionName "[^"]*"/, `versionName "${vn.replace(/"/g, '')}"`);
g = g.replace(/minifyEnabled true/, 'minifyEnabled false');
fs.writeFileSync(bg, g);

// 2. Icon: the bear at every density (Android scales it)
const icon = path.join(__dirname, '..', 'art', 'icon-512.png');
if (fs.existsSync(icon)) for (const d of fs.readdirSync(res)) {
  if (!d.startsWith('mipmap-')) continue;
  if (d.includes('anydpi')) { fs.rmSync(path.join(res, d), { recursive: true, force: true }); continue; }
  for (const n of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png']) fs.copyFileSync(icon, path.join(res, d, n));
}

// 3. Night-blue splash and launcher background
const colors = path.join(res, 'values', 'ic_launcher_background.xml');
if (fs.existsSync(colors)) fs.writeFileSync(colors, fs.readFileSync(colors, 'utf8').replace(/#[0-9A-Fa-f]{6}/, '#051652'));

// 4. Littlespring link: a receiver for Littlespring's note and the SBLink plugin that hands it to the page
const pkgDir = path.join(SRC, 'java', 'app', 'storybound');
for (const f of fs.readdirSync(path.join(__dirname, 'android-src'))) fs.copyFileSync(path.join(__dirname, 'android-src', f), path.join(pkgDir, f));
const ma = path.join(pkgDir, 'MainActivity.java');
let a = fs.readFileSync(ma, 'utf8');
if (!a.includes('LinkPlugin')) {
  if (a.includes('super.onCreate(savedInstanceState);')) a = a.replace('super.onCreate(savedInstanceState);', 'registerPlugin(LinkPlugin.class);\n        super.onCreate(savedInstanceState);');
  else a = a.replace(/public class MainActivity extends BridgeActivity \{\s*\}/, 'public class MainActivity extends BridgeActivity {\n    @Override\n    protected void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(LinkPlugin.class);\n        super.onCreate(savedInstanceState);\n    }\n}');
  must(a.includes('registerPlugin(LinkPlugin.class)'), 'could not register LinkPlugin in MainActivity');
  fs.writeFileSync(ma, a);
}
const mf = path.join(SRC, 'AndroidManifest.xml');
let m = fs.readFileSync(mf, 'utf8');
if (!m.includes('LinkReceiver')) m = m.replace('</application>', '    <receiver android:name=".LinkReceiver" android:exported="true"><intent-filter><action android:name="app.storybound.LITTLESPRING_NOTE" /></intent-filter></receiver>\n    </application>');
must(m.includes('LinkReceiver'), 'could not add LinkReceiver to the manifest');
fs.writeFileSync(mf, m);

// 5. Reminders: a small white campfire for the status bar (Android tints it; see capacitor.config.json LocalNotifications.smallIcon)
const dr = path.join(res, 'drawable'); fs.mkdirSync(dr, { recursive: true });
fs.writeFileSync(path.join(dr, 'ic_stat_storybound.xml'), `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#FFFFFFFF" android:pathData="M12,2.5C12.6,5.6 16.5,7.4 16.5,11.6C16.5,14.3 14.5,16.4 12,16.4C9.5,16.4 7.5,14.3 7.5,11.8C7.5,9.6 8.8,8.3 9.6,7.3C9.8,8.6 10.5,9.6 11.4,9.9C11,7.5 11.2,4.6 12,2.5Z"/>
  <path android:fillColor="#FFFFFFFF" android:pathData="M3.6,18.2L19.9,21.4L20.4,19.6L4.1,16.4Z"/>
  <path android:fillColor="#FFFFFFFF" android:pathData="M20.4,18.2L4.1,21.4L3.6,19.6L19.9,16.4Z"/>
</vector>
`);

console.log('apply-native: version', vc, vn);
