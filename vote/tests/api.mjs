// 本地接口测试，步骤见 README.md：npm run test:api -- http://localhost:5173
// 测试码 AAAA2222 / BBBB3333 / CCCC4444（成员）、ADMN5555（管理员）只写进本地模拟数据库。
import assert from "node:assert/strict";
const base = process.argv[2];
if (!/^http:\/\/(localhost|127\.0\.0\.1):/.test(base ?? "")) throw new Error("只允许对本地地址运行");
const call = async (path, body, init = {}) => {
  const r = await fetch(base + path, body === undefined ? init : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), ...init });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const A = "AAAA-2222", B = "bbbb 3333", C = "CCCC4444", ADM = "ADMN-5555";
const is = (r, status, error) => { assert.equal(r.status, status, JSON.stringify(r)); if (error) assert.equal(r.body.error, error); return r.body; };
let n = 0; const ok = (name) => console.log(`✓ ${++n} ${name}`);

let r = is(await call("/api/poll"), 200); assert.deepEqual([r.open, r.voted, r.invited, r.maxPicks], [true, 0, 3, 3]); ok("公开信息");
is(await call("/api/me", { code: "ZZZZ-9999" }), 401, "bad_code"); is(await call("/api/me", { code: "' OR 1=1 --" }), 401, "bad_code"); is(await call("/api/me", { code: 5 }), 401, "bad_code"); ok("错误邀请码");
r = is(await call("/api/me", { code: A }), 200); assert.deepEqual([r.role, r.vote, r.results], ["voter", null, null]); ok("没投过票看不到票数");
for (const picks of [[], ["02-synth-bench", "02-synth-bench"], ["x"], ["01-gradient-landscape", "02-synth-bench", "03-type-tokens", "04-living-threshold"], "02-synth-bench", [1]]) is(await call("/api/vote", { code: A, picks }), 400, "bad_request");
is(await call("/api/vote", { code: A, picks: ["02-synth-bench"], note: "长".repeat(201) }), 400, "bad_request"); ok("无效选择被拒");
r = is(await call("/api/vote", { code: A, picks: ["02-synth-bench", "09-manga-tunnel"], note: " <b>旋钮</b> " }), 200);
assert.equal(r.vote.note, "<b>旋钮</b>"); assert.deepEqual(r.results, { voted: 1, counts: { "02-synth-bench": 1, "09-manga-tunnel": 1 } }); ok("首次投票");
r = is(await call("/api/vote", { code: A, picks: ["15-sticker-club"] }), 200); assert.deepEqual(r.results, { voted: 1, counts: { "15-sticker-club": 1 } }); ok("改票是覆盖，不会多算");
const rs = await Promise.all(Array.from({ length: 10 }, () => call("/api/vote", { code: B, picks: ["15-sticker-club", "16-descent"] }))); rs.forEach((x) => is(x, 200));
r = is(await call("/api/me", { code: B }), 200); assert.deepEqual(r.results, { voted: 2, counts: { "15-sticker-club": 2, "16-descent": 1 } }); ok("同一个码并发提交 10 次只算一票");
is(await call("/api/vote", { code: ADM, picks: ["16-descent"] }), 403, "forbidden"); is(await call("/api/admin/deadline", { code: A, closesAt: null }), 403, "forbidden"); ok("权限分开");
r = is(await call("/api/me", { code: ADM }), 200); assert.equal(r.role, "admin"); assert.equal(r.notes.length, 2); assert.ok(!JSON.stringify(r).match(/hash|AAAA|BBBB/)); ok("管理员能看理由，返回里没有邀请码");
is(await call("/api/admin/deadline", { code: ADM, closesAt: "x" }), 400); r = is(await call("/api/admin/deadline", { code: ADM, closesAt: Date.now() - 1000 }), 200); assert.equal(r.poll.open, false);
is(await call("/api/vote", { code: C, picks: ["16-descent"] }), 403, "closed"); is(await call("/api/vote", { code: A, picks: ["16-descent"] }), 403, "closed");
r = is(await call("/api/me", { code: A }), 200); assert.deepEqual(r.vote.picks, ["15-sticker-club"]); assert.ok(r.results); ok("截止后不能投或改，仍能看结果");
r = is(await call("/api/admin/deadline", { code: ADM, closesAt: null }), 200); assert.equal(r.poll.open, true); is(await call("/api/vote", { code: C, picks: ["16-descent"] }), 200); ok("重新开放");
is(await call("/api/me", undefined, { method: "POST", headers: { "content-type": "text/plain" }, body: `{"code":"${A}"}` }), 400); is(await call("/api/me", { code: A, x: "y".repeat(5000) }), 400); is(await call("/api/nope"), 404); ok("异常请求");
for (const [p, t] of [["/", "text/html"], ["/demos/01-gradient-landscape/index.html", "text/html"], ["/assets/gallery/data.js", "javascript"]]) { const f = await fetch(base + p); assert.equal(f.status, 200, p); assert.ok(f.headers.get("content-type").includes(t), p); } ok("图册和演示页面能打开");
let limited = 0; for (let i = 0; i < 130; i++) if ((await call("/api/poll")).status === 429) limited++; assert.ok(limited > 0); ok(`限流生效（多出的 ${limited} 次被拒）`);
