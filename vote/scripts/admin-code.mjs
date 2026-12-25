// 生成一个新的管理员码。明文只写到 private/（不进仓库），数据库里只有哈希。
// 用法: node scripts/admin-code.mjs，然后按提示执行 SQL
import { createHash, randomInt } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../private/", import.meta.url));
if (existsSync(dir + "admin.txt")) throw new Error("private/admin.txt 已存在；要换新码，先自己移走它");
const ABC = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const code = Array.from({ length: 8 }, () => ABC[randomInt(ABC.length)]).join("");
const shown = `${code.slice(0, 4)}-${code.slice(4)}`;
mkdirSync(dir, { recursive: true, mode: 0o700 });
writeFileSync(dir + "admin.txt", `管理员码（看结果和理由、设截止时间、下载 CSV，不要外传）\n${shown}\nhttps://vote.bzf.qzz.io/#code=${shown}\n`, { mode: 0o600 });
console.log(`明文已写到 ${dir}admin.txt。执行这条 SQL 生效：
DELETE FROM codes; INSERT INTO codes (hash, role) VALUES ('${createHash("sha256").update(code).digest("hex")}', 'admin');`);
