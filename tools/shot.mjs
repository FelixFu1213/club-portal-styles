// 用法: node tools/shot.mjs demos/xx [--steps 6]
import { createRequire } from 'module';
import path from 'path'; import fs from 'fs'; import { pathToFileURL, fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(root, 'tools/'));
const { chromium } = require('playwright-core');
const dir = path.resolve(process.argv[2]); const name = path.basename(dir);
const si = process.argv.indexOf('--steps'); const steps = si > 0 ? +process.argv[si + 1] : 6;
const out = path.join(root, 'shots', name); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const url = pathToFileURL(path.join(dir, 'index.html')).href;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist', '--allow-file-access-from-files=false'] });
await Promise.all([['desktop', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, true]].map(async ([tag, vp, mobile]) => {
  const c = await b.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const p = await c.newPage(); const errs = [];
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
  p.on('pageerror', e => errs.push('EXCEPTION: ' + e.message)); p.on('requestfailed', r => errs.push('REQFAIL: ' + r.url()));
  await p.goto(url); await p.waitForTimeout(2000); await p.screenshot({ path: `${out}/${tag}-0.png` });
  await p.waitForTimeout(1500);
  const n = mobile ? Math.min(steps, 4) : steps;
  for (let i = 1; i <= n; i++) {
    await p.evaluate(([i, n]) => { const y = (document.documentElement.scrollHeight - innerHeight) * i / n; window.scrollTo({ top: y, behavior: 'instant' }); }, [i, n]);
    await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/${tag}-${i}.png` });
  }
  const m = await p.evaluate(async () => { let f = 0; const t = performance.now(); await new Promise(r => { const k = () => { f++; performance.now() - t < 2000 ? requestAnimationFrame(k) : r(); }; k(); }); return { fps: Math.round(f / ((performance.now() - t) / 1000)), overflowX: document.documentElement.scrollWidth - innerWidth, pageHeight: document.documentElement.scrollHeight, links: document.querySelectorAll('a').length, chars: document.body.innerText.length }; });
  console.log(tag, JSON.stringify(m), errs.length ? '\n  ' + [...new Set(errs)].slice(0, 12).join('\n  ') : 'no console errors'); await c.close();
}));
await b.close(); console.log('截图目录:', out);
