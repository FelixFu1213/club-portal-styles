// 把图册复制到 public/（部署用），并生成可投票的方案列表
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const vote = fileURLToPath(new URL("../", import.meta.url));
const out = vote + "public/";
mkdirSync(out, { recursive: true });
for (const p of ["assets", "demos"]) cpSync(root + p, out + p, { recursive: true });
cpSync(vote + "page/index.html", out + "index.html"); // 投票页自己的首页；仓库根目录的 index.html 是 GitHub Pages 的模板页
writeFileSync(out + "_headers", "/*\n  X-Robots-Tag: noindex\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: same-origin\n/assets/fonts/files/*\n  Cache-Control: public, max-age=31536000, immutable\n/assets/vendor/*\n  Cache-Control: public, max-age=86400\n");
const ids = readdirSync(root + "demos").filter((d) => existsSync(`${root}demos/${d}/index.html`)).sort();
writeFileSync(vote + "src/demos.json", JSON.stringify(ids, null, 2) + "\n");
console.log(`已准备 ${ids.length} 个方案`);
