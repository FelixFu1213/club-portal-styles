// 生成邀请码。明文只写到 private/（不进仓库），数据库里只有哈希。
// 用法: node scripts/codes.mjs <成员数>
import { createHash, randomInt } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const n = Number(process.argv[2]);
if (!Number.isInteger(n) || n < 1 || n > 500) throw new Error("用法: node scripts/codes.mjs <成员数>");
const dir = fileURLToPath(new URL("../private/", import.meta.url));
if (existsSync(dir + "invites.csv")) throw new Error("private/invites.csv 已存在；为免覆盖发出去的码，先自己移走它");
const ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const make = () => Array.from({ length: 8 }, () => ABC[randomInt(ABC.length)]).join("");
const codes = new Set();
while (codes.size < n + 1) codes.add(make());
const [admin, ...voters] = codes;
const show = (c) => `${c.slice(0, 4)}-${c.slice(4)}`;
const link = (c) => `https://vote.bzf.qzz.io/#code=${show(c)}`;
const hash = (c) => createHash("sha256").update(c).digest("hex");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const save = (f, s) => writeFileSync(dir + f, s, { mode: 0o600 });
save("invites.csv", "\ufeff编号,邀请码,专属链接,发给谁\n" + voters.map((c, i) => `${i + 1},${show(c)},${link(c)},`).join("\n") + "\n");
save("admin.txt", `管理员码（只看结果和设截止时间，不能投票，不要发给成员）\n${show(admin)}\n${link(admin)}\n`);
save("codes.sql", "INSERT INTO codes (hash, role) VALUES\n" + [[admin, "admin"], ...voters.map((c) => [c, "voter"])].map(([c, r]) => `('${hash(c)}', '${r}')`).join(",\n") + ";\n");
console.log(`已生成 ${voters.length} 个成员码和 1 个管理员码，在 ${dir}`);
