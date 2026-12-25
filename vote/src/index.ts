import demos from "./demos.json";

const MAX_PICKS = 3;
const MAX_NOTE = 200;
const MAX_BODY = 4096;
// 谁都能投，留个上限防止被脚本灌爆数据库
const MAX_VOTES = 2000;
const DEMOS = new Set<string>(demos);

interface Env {
  DB: D1Database;
  LIMITER: RateLimit;
}

class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}
const badRequest = (message: string) => new ApiError(400, "bad_request", message);

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });

async function readBody(request: Request): Promise<Record<string, unknown>> {
  // 要求 JSON 类型：别的网站发起的跨站请求会先被浏览器预检拦下
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw badRequest("请求格式不对。");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) throw badRequest("内容太长了。");
  const text = await request.text();
  if (text.length > MAX_BODY) throw badRequest("内容太长了。");
  try {
    const body: unknown = JSON.parse(text);
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {}
  throw badRequest("请求格式不对。");
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

type Who = { role: "voter" | "admin"; hash: string };

/** 投票的人：浏览器自己生成的随机编号，只用来认出同一台设备好改票 */
async function voter(raw: unknown): Promise<Who> {
  if (typeof raw !== "string" || !/^[0-9a-f]{32}$/.test(raw)) throw badRequest("设备编号不对，刷新页面再试。");
  return { role: "voter", hash: await sha256(raw) };
}

async function admin(env: Env, raw: unknown): Promise<Who> {
  const code = typeof raw === "string" ? raw.toUpperCase().replace(/[\s-]/g, "") : "";
  if (/^[2-9A-HJKMNP-Z]{8}$/.test(code)) {
    const hash = await sha256(code);
    if (await env.DB.prepare("SELECT 1 FROM codes WHERE hash = ? AND role = 'admin'").bind(hash).first()) return { role: "admin", hash };
  }
  throw new ApiError(401, "bad_code", "管理员码不对，检查一下有没有输错。");
}

async function poll(env: Env) {
  const row = await env.DB.prepare(
    "SELECT closes_at, (SELECT count(*) FROM votes) AS voted FROM settings WHERE id = 1",
  ).first<{ closes_at: number | null; voted: number }>();
  if (!row) throw new Error("settings row missing");
  return {
    open: row.closes_at === null || Date.now() < row.closes_at,
    closesAt: row.closes_at, maxPicks: MAX_PICKS, maxNote: MAX_NOTE, voted: row.voted,
  };
}

async function results(env: Env) {
  const { results: rows } = await env.DB.prepare(
    "SELECT j.value AS id, count(*) AS n FROM votes, json_each(votes.picks) AS j GROUP BY j.value",
  ).all<{ id: string; n: number }>();
  const voted = await env.DB.prepare("SELECT count(*) AS n FROM votes").first<number>("n");
  return { voted: voted ?? 0, counts: Object.fromEntries(rows.map((r) => [r.id, r.n])) };
}

type VoteRow = { picks: string; note: string; updated_at: number };
const toVote = (r: VoteRow) => ({ picks: JSON.parse(r.picks) as string[], note: r.note, updatedAt: r.updated_at });

async function me(env: Env, who: Who) {
  if (who.role === "admin") {
    const { results: rows } = await env.DB.prepare("SELECT picks, note, updated_at FROM votes ORDER BY updated_at DESC").all<VoteRow>();
    return { role: "admin", results: await results(env), notes: rows.map(toVote), poll: await poll(env) };
  }
  const row = await env.DB.prepare("SELECT picks, note, updated_at FROM votes WHERE hash = ?").bind(who.hash).first<VoteRow>();
  // 没投过就不返回票数，不能只靠页面隐藏
  return { role: "voter", vote: row ? toVote(row) : null, results: row ? await results(env) : null, poll: await poll(env) };
}

async function vote(env: Env, body: Record<string, unknown>) {
  const who = await voter(body.id);
  const { picks, note = "" } = body;
  if (!Array.isArray(picks) || picks.length < 1 || picks.length > MAX_PICKS) throw badRequest(`请选 1 到 ${MAX_PICKS} 个方案。`);
  if (new Set(picks).size !== picks.length || !picks.every((p) => typeof p === "string" && DEMOS.has(p))) throw badRequest("选择里有不认识的方案，刷新页面再试。");
  if (typeof note !== "string" || note.trim().length > MAX_NOTE) throw badRequest(`理由最多 ${MAX_NOTE} 字。`);
  const now = Date.now();
  // 截止判断和写入放在同一条语句里，避免踩点提交
  const done = await env.DB.prepare(
    `INSERT INTO votes (hash, picks, note, updated_at)
     SELECT ?1, ?2, ?3, ?4 FROM settings WHERE id = 1 AND (closes_at IS NULL OR closes_at > ?4)
       AND ((SELECT count(*) FROM votes) < ${MAX_VOTES} OR EXISTS (SELECT 1 FROM votes WHERE hash = ?1))
     ON CONFLICT (hash) DO UPDATE SET picks = excluded.picks, note = excluded.note, updated_at = excluded.updated_at`,
  ).bind(who.hash, JSON.stringify(picks), note.trim(), now).run();
  if (!done.meta.changes) {
    if ((await poll(env)).open) throw new ApiError(403, "full", "票数已经满了，联系管理员。");
    throw new ApiError(403, "closed", "投票已经截止，不能再投或修改了。");
  }
  return me(env, who);
}

async function deadline(env: Env, body: Record<string, unknown>) {
  const who = await admin(env, body.code);
  const { closesAt } = body;
  if (closesAt !== null && !(Number.isSafeInteger(closesAt) && (closesAt as number) > 0)) throw badRequest("截止时间不对。");
  await env.DB.prepare("UPDATE settings SET closes_at = ? WHERE id = 1").bind(closesAt).run();
  return me(env, who);
}

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    try {
      const { success } = await env.LIMITER.limit({ key: request.headers.get("cf-connecting-ip") ?? "local" });
      if (!success) throw new ApiError(429, "slow_down", "操作太频繁，等一分钟再试。");
      const route = `${request.method} ${pathname}`;
      if (route === "GET /api/poll") return json(await poll(env));
      if (route === "POST /api/me") {
        const body = await readBody(request);
        return json(await me(env, "code" in body ? await admin(env, body.code) : await voter(body.id)));
      }
      if (route === "POST /api/vote") return json(await vote(env, await readBody(request)));
      if (route === "POST /api/admin/deadline") return json(await deadline(env, await readBody(request)));
      return json({ error: "not_found", message: "没有这个接口。" }, 404);
    } catch (e) {
      if (e instanceof ApiError) return json({ error: e.code, message: e.message }, e.status);
      console.error(JSON.stringify({ path: pathname, error: e instanceof Error ? e.message : String(e) }));
      return json({ error: "server_error", message: "服务器出了点问题，稍后再试。" }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
