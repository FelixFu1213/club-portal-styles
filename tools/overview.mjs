// 用法: node tools/overview.mjs  把 assets/gallery/ 的 16 张封面拼成 README 总览图，输出到 docs/overview.jpg
import { createRequire } from 'module'; import path from 'path'; import fs from 'fs'; import { pathToFileURL, fileURLToPath } from 'url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const { chromium } = createRequire(path.join(root, 'tools/'))('playwright-core');
const out = path.join(root, 'docs/overview.jpg'), page = path.join(root, `.overview-${process.pid}.html`);
// 临时页放在仓库根目录，才能用相对路径读到字体和封面
fs.writeFileSync(page, `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="assets/fonts/fonts.css"><style>
*{box-sizing:border-box;margin:0}body{width:2400px;padding:40px;background:#e9eae6;color:#15171a;display:grid;grid-template-columns:repeat(4,1fr);gap:36px 28px;font-family:"Noto Sans SC",sans-serif}
img{display:block;width:100%;aspect-ratio:16/10}p{display:flex;align-items:baseline;gap:14px;margin-top:12px;font-size:36px;line-height:1.3;font-weight:900}b{font:700 30px/1 "JetBrains Mono",monospace;color:#5c6066}
</style><script src="assets/gallery/data.js"></script><script>
document.body.innerHTML = DEMOS.map(d => '<div><img src="assets/gallery/' + d.id + '.jpg"><p><b>' + d.id.slice(0, 2) + '</b>' + d.n + '</p></div>').join('');
</script>`.replace('<script>\ndocument', '<body><script>\ndocument'));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
try {
  const p = await b.newPage({ viewport: { width: 2400, height: 1000 } }); await p.goto(pathToFileURL(page).href);
  await p.evaluate(async () => { await Promise.all([...document.images].map(i => i.decode())); await document.fonts.ready; });
  await p.screenshot({ path: out, type: 'jpeg', quality: 85, fullPage: true });
} finally { await b.close(); fs.rmSync(page); }
console.log(out, (fs.statSync(out).size / 1024 | 0) + 'KB');
