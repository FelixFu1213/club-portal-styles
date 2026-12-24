// 用法: node tools/preview.mjs demos/xx [--dark]  录制约 7 秒滚动预览 + 封面图，输出到 assets/gallery/
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import os from 'os'; import { execFileSync } from 'child_process'; import { pathToFileURL, fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const { chromium } = createRequire(path.join(root, 'tools/'))('playwright-core');
const dir = path.resolve(process.argv[2]), name = path.basename(dir), out = path.join(root, 'assets/gallery'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pv-'));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? +process.argv[i + 1] : d; };
const wait = arg('--wait', 3500), to = arg('--to', 0.45), cover = arg('--cover', -1);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage(); await p.goto(pathToFileURL(path.join(dir, 'index.html')).href); await p.waitForTimeout(wait);
if (cover < 0) await p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 84 });
const cdp = await p.context().newCDPSession(p); const fr = [];
cdp.on('Page.screencastFrame', f => { fr.push([f.metadata.timestamp, Buffer.from(f.data, 'base64')]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: 960, maxHeight: 600 });
await p.evaluate(async to => { const max = (document.documentElement.scrollHeight - innerHeight) * to, t0 = performance.now(), D = 7000; await new Promise(r => { const k = () => { const t = Math.min((performance.now() - t0) / D, 1); scrollTo({ top: max * Math.max(0, t - .1) / .9, behavior: 'instant' }); t < 1 ? requestAnimationFrame(k) : r(); }; k(); }); }, to);
await cdp.send('Page.stopScreencast');
if (cover >= 0) { await p.evaluate(c => scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * c, behavior: 'instant' }), cover); await p.waitForTimeout(2500); await p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 84 }); }
await b.close(); let l = ''; fr.forEach(([t, d], i) => { fs.writeFileSync(`${tmp}/${i}.jpg`, d); l += `file '${tmp}/${i}.jpg'\nduration ${i + 1 < fr.length ? Math.max(.01, fr[i + 1][0] - t).toFixed(4) : .05}\n`; }); fs.writeFileSync(`${tmp}/l.txt`, l);
execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', `${tmp}/l.txt`, '-vf', 'fps=24,scale=800:500', '-c:v', 'libvpx-vp9', '-crf', '45', '-b:v', '0', '-cpu-used', '5', '-row-mt', '1', '-pix_fmt', 'yuv420p', `${out}/${name}.webm`]);
fs.rmSync(tmp, { recursive: true }); console.log(name, fr.length, 'frames', (fs.statSync(`${out}/${name}.webm`).size / 1024 | 0) + 'KB');
