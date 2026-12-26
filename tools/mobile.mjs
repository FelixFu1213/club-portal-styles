// 用法: node tools/mobile.mjs [编号-名称 ...]  截手机首屏（390×844），输出到 assets/gallery/<名称>-m.jpg；不带参数则全部重截
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import { pathToFileURL, fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const { chromium } = createRequire(path.join(root, 'tools/'))('playwright-core');
const all = process.argv.length > 2 ? process.argv.slice(2).map(a => path.basename(a)) : fs.readdirSync(path.join(root, 'demos')).sort();
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let n; (n = all.shift());) { const p = await c.newPage(); await p.goto(pathToFileURL(path.join(root, 'demos', n, 'index.html')).href); await p.waitForTimeout(10000); await p.screenshot({ path: path.join(root, 'assets/gallery', n + '-m.jpg'), type: 'jpeg', quality: 80 }); await p.close(); console.log(n); }
}));
await b.close();
