/* 图册投票。接口约定见 vote/API.md。依赖 data.js（DEMOS）和 vote/page/index.html 里的 $ / list。 */
(() => {
'use strict';
const SITE = 'https://vote.bzf.qzz.io/';
// GitHub Pages 和本地文件没有接口：只能选，选完带着选择跳到投票站
const API = location.protocol !== 'file:' && !location.hostname.endsWith('github.io');
const KEYS = { picks: 'style-picks', sent: 'style-sent', id: 'style-id', code: 'style-code' }, NOTE = 'style-note';

/* ---------- 小工具 ---------- */
const read = (k, s = 'localStorage') => { try { return window[s].getItem(k); } catch { return null; } };
const write = (k, v, s = 'localStorage') => { try { v == null ? window[s].removeItem(k) : window[s].setItem(k, v); } catch {} };
const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter(k => k != null)); return n; };
const byId = new Map(DEMOS.map(d => [d.id, d]));
const no = id => id.slice(0, 2), name = id => byId.get(id)?.n ?? id;
const clean = ids => [...new Set(Array.isArray(ids) ? ids : [])].filter(id => byId.has(id));
const readIds = k => { try { return clean(JSON.parse(read(k))); } catch { return []; } };
const same = (a, b) => { a = [...a]; b = new Set(b); return a.length === b.size && a.every(x => b.has(x)); };
const quote = ids => [...ids].sort().map(id => `「${name(id)}」`).join('');
// 管理员码：满 8 位才加横杠
const normal = s => { const c = String(s).normalize('NFKC').toUpperCase().replace(/[^0-9A-Z]/g, ''); return c.length === 8 ? c.slice(0, 4) + '-' + c.slice(4) : c; };
const readId = () => { const v = read(KEYS.id) || ''; return /^[0-9a-f]{32}$/.test(v) ? v : ''; };
const newId = () => { const v = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); write(KEYS.id, v); return v; };
const day = t => {
  const d = new Date(t), o = { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
  if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
  return new Intl.DateTimeFormat('zh-CN', o).format(d);
};
const left = t => { const h = (t - now()) / 36e5; return h < 1 ? '不到 1 小时' : h < 48 ? `${Math.floor(h)} 小时` : `${Math.floor(h / 24)} 天`; };

/* ---------- 状态 ---------- */
let picks = new Set(readIds(KEYS.picks));   // 正在选的
let id = API ? readId() : '';               // 这台设备的随机编号，第一次提交时才生成
let sent = id ? readIds(KEYS.sent) : [];    // 服务器上我的票；空数组 = 没投过
let code = API ? read(KEYS.code) || '' : '', linkCode = '';   // 管理员码；链接里的先放 linkCode，确认有效才存
let me = null, adm = null, poll = null, fail = '', busy = false;
let touched = false, fromLink = false, filter = 'all', blocked = '', blockTimer, closeTimer, skew = 0, loadedAt = 0, seq = 0;
const now = () => Date.now() + skew;
const max = () => poll?.maxPicks ?? 3, maxNote = () => poll?.maxNote ?? 200;
const closed = () => !!poll && !poll.open;
const dirty = () => sent.length > 0 && !same(picks, sent);
const savePicks = () => write(KEYS.picks, JSON.stringify([...picks]));
const say = t => { $('#live').textContent = t; };
const setCode = c => { code = c; write(KEYS.code, c || null); };
const setNote = t => write(NOTE, t, 'sessionStorage');

/* ---------- 链接里带来的管理员码和选择 ---------- */
function readHash() {
  const q = new URLSearchParams(location.hash.slice(1)), c = normal(q.get('code') || ''), ids = q.get('picks');
  if (!q.has('code') && ids === null) return false;
  if (API && c) linkCode = c;
  if (ids !== null) { const got = clean(ids.split(',').map(s => s.trim())); if (got.length) { picks = new Set(got); fromLink = true; savePicks(); } }
  try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  return true;
}

/* ---------- 接口 ---------- */
async function call(path, body) {
  const ctl = new AbortController; let late = false, r, data = null;
  const t = setTimeout(() => { late = true; ctl.abort(); }, 15000);
  try {
    r = await fetch('/api/' + path, { method: body ? 'POST' : 'GET', headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body), signal: ctl.signal, cache: 'no-store' });
    data = await r.json().catch(e => { if (late) throw e; return null; });
  } catch {
    throw { kind: 'offline', text: late ? '等了 15 秒，投票服务器没有回应。' : navigator.onLine === false ? '现在没有连上网。' : '连不上投票服务器。' };
  } finally { clearTimeout(t); }
  const date = Date.parse(r.headers.get('date') || ''); if (date) skew = Math.abs(date - Date.now()) > 5000 ? date - Date.now() : 0;
  if (!r.ok || !data) throw { kind: data?.error || 'server', text: typeof data?.message === 'string' ? data.message : `投票服务器出了点问题（${r.status}），稍后再试。` };
  return data;
}

/** 收下服务器上我的票。本机还没提交的改动不会被盖掉。 */
function adopt(d, submitted) {
  const mine = clean(d.vote?.picks), draft = picks.size > 0 && !same(picks, sent) && (fromLink || touched || sent.length > 0);
  me = d;
  if (mine.length && (submitted || !draft)) { picks = new Set(mine); savePicks(); }
  sent = mine; write(KEYS.sent, mine.length ? JSON.stringify(mine) : null);
  if (submitted) touched = fromLink = false;
}
function adoptPoll(p) {
  poll = p; fail = ''; loadedAt = Date.now(); clearTimeout(closeTimer);
  if (p.open && p.closesAt) { const ms = p.closesAt - now() + 800; if (ms < 2 ** 31) closeTimer = setTimeout(load, Math.max(ms, 1000)); }
}

async function load() {
  if (!API) return;
  id ||= readId();   // 可能刚在另一个标签页投过
  const n = ++seq, c = linkCode || code;
  try {
    const [v, a] = await Promise.all([
      id ? call('me', { id }) : null,
      c ? call('me', { code: c }).catch(e => { if (e.kind !== 'bad_code') throw e; return null; }) : null,
    ]);
    const p = (a ?? v)?.poll ?? await call('poll');
    if (n !== seq) return;
    adoptPoll(p); if (v) adopt(v); adm = a;
    if (a) setCode(c);
    else if (linkCode) { linkCode = ''; if (code) return load(); }   // 以前发出去的成员邀请码链接：当普通访问
    else if (c) setCode('');
    linkCode = '';
  } catch (e) {
    if (n !== seq) return;
    fail = e.text;
  }
  draw();
}

/* ---------- 选择 ---------- */
function toggle(id) {
  if (picks.has(id)) { picks.delete(id); unblock(); }
  else if (picks.size >= max()) return block(picks.size > max() ? `你选了 ${picks.size} 个，最多 ${max()} 个。先在这里取消几个，再选「${name(id)}」。` : `最多选 ${max()} 个。先取消一个，再选「${name(id)}」。`);
  else { picks.add(id); unblock(); }
  touched = true; savePicks(); draw();
  say(`${picks.has(id) ? '已选' : '已取消'}「${name(id)}」，现在选了 ${picks.size} 个`);
}
function block(t) {
  clearTimeout(blockTimer); $('#full').replaceChildren();
  blocked = t; drawTray(); blockTimer = setTimeout(() => { unblock(); drawTray(); }, 12000);
}
function unblock() { clearTimeout(blockTimer); blocked = ''; }
function overLimit() {
  if (picks.size <= max()) return false;
  block(`最多投 ${max()} 个，还要取消 ${picks.size - max()} 个才能提交。`); return true;
}

/* ---------- 画面 ---------- */
function draw() { drawCards(); drawInfo(); drawTray(); drawResults(); drawAdmin(); if ($('#dlg').open) drawDialog(); }

function drawCards() {
  const end = closed(), shown = end ? new Set(sent) : picks; let n = 0;
  list.classList.toggle('full3', !end && picks.size >= max());
  for (const card of list.children) {
    const d = byId.get(card.dataset.id), on = shown.has(d.id), b = card.querySelector('[data-pick]');
    card.classList.toggle('picked', on);
    b.setAttribute('aria-pressed', on); b.textContent = on ? '已选' : '选它'; b.setAttribute('aria-label', `${on ? '已选' : '选它'}：${d.n}`); b.hidden = end;
    card.querySelector('.was')?.remove(); if (end && on) b.after(el('span', { className: 'was' }, '我投的'));
    const had = card.contains(document.activeElement);
    card.hidden = !(filter === 'all' || filter === d.tone || (filter === 'pick' && on)); if (!card.hidden) n++;
    if (had && card.hidden) $('[data-f=pick]').focus();
  }
  $('#none').hidden = n > 0;
  $('#none').textContent = end ? '投票已截止，这里没有你投过的方案。' : `还没有选。看到喜欢的，点它旁边的“选它”，最多 ${max()} 个。`;
}

const when = () => !poll ? '' : closed() ? `投票已截止（${day(poll.closesAt)}）` : poll.closesAt ? `投票到 ${day(poll.closesAt)} 截止，还有 ${left(poll.closesAt)}` : '投票进行中，还没定截止时间';
function drawInfo() {
  const out = [];
  if (!API) out.push(el('p', {}, '在这里选好，点底部的“去投票”，会带着你的选择跳到投票站。'));
  else if (poll) {
    out.push(el('p', {}, el('b', {}, when())));
    if (sent.length) out.push(el('p', {}, closed() ? '你投过票，结果在页面下方。' : '这台设备已经投过了，截止前都可以改。'));
    if (adm) out.push(el('p', {}, '管理员已登录。', el('button', { className: 'lk', type: 'button', onclick: () => goTo('#admin') }, '去管理')));
  }
  if (fail) out.push(el('p', {}, fail + (closed() ? '' : '可以先选着，选择会留在这台设备上。'), retry()));
  const box = $('#info'), key = out.map(n => n.textContent).join('\n');
  if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...out); }   // 没变就不动，免得读屏重复念
}
const retry = () => el('button', { className: 'lk', type: 'button', onclick: load }, '重试');

const X = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" stroke-width="2"/></svg>';
function drawTray() {
  const end = closed(), shown = [...(end ? sent : picks)].sort(), voted = sent.length > 0, changed = dirty() && !end;
  const over = shown.length > max(), on = shown.length > 0 || changed;
  $('#tray').classList.toggle('on', on);
  if ($('#full').textContent !== blocked) $('#full').replaceChildren(...(blocked ? [el('p', {}, blocked)] : []));
  $('#ts').textContent = end ? '投票已截止，你投了' : over ? `选了 ${shown.length} 个，要取消 ${shown.length - max()} 个` : !shown.length ? '一个都没选，原来投的还算数' : changed ? '有改动，还没提交' : voted ? '你投了' : `已选 ${shown.length} / ${max()}`;
  const box = $('#chips'), key = shown.join() + end;   // 没变就不重画，免得后台刷新时丢焦点
  if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...shown.map(id => {
    const body = [el('i', {}, no(id)), el('u', {}, name(id))]; if (end) return el('li', {}, el('span', { className: 'c' }, ...body));
    const b = el('button', { type: 'button', onclick: () => { const i = shown.indexOf(id); toggle(id); const rest = $('#chips').querySelectorAll('button'); (rest[Math.min(i, rest.length - 1)] ?? (sent.length ? $('#undo') : list.querySelector(`[data-pick="${id}"]`))).focus({ preventScroll: true }); } }, ...body);
    b.insertAdjacentHTML('beforeend', X); b.setAttribute('aria-label', `取消选择 ${no(id)} ${name(id)}`); return el('li', {}, b);
  })); }
  $('#undo').hidden = !changed;
  const go = $('#go'), link = $('#golink'); link.hidden = API; go.hidden = !API || (!end && !shown.length);
  if (!API) link.href = `${SITE}#picks=${shown.join(',')}`;
  go.textContent = end ? '看结果' : changed ? '提交修改' : voted ? '修改投票' : '提交投票';
  for (const b of [go, link]) over && !end ? b.setAttribute('aria-disabled', 'true') : b.removeAttribute('aria-disabled');
  size();
}
const size = () => document.documentElement.style.setProperty('--tray', ($('#tray').classList.contains('on') ? $('#tray').offsetHeight + 24 : 96) + 'px');

function goTo(sel) { const s = $(sel); s.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); s.focus({ preventScroll: true }); }

/* ---------- 结果 ---------- */
function drawResults() {
  const box = $('#rs'), r = adm?.results ?? (sent.length ? me?.results : null), out = [];
  if (!API) out.push(el('p', {}, '投完就能看到结果。投票和结果都在投票站：'), el('p', {}, el('a', { className: 'lk', href: SITE }, 'vote.bzf.qzz.io')));
  else if (r) {
    out.push(el('p', { className: 'sum' }, el('b', {}, `${r.voted} 人已投`), el('span', {}, when())));
    if (dirty() && !closed()) out.push(el('p', {}, '蓝色是你已经提交的票。刚才的改动要提交后才算。'));
    const rows = Object.entries(r.counts).filter(([id, n]) => byId.has(id) && n > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    if (rows.length) out.push(ranking(rows));
    const none = DEMOS.filter(d => !rows.some(([id]) => id === d.id));
    if (rows.length && none.length) out.push(el('p', {}, `还没有人选：${none.map(d => d.n).join('、')}`));
    if (!rows.length) out.push(el('p', {}, '还没有人投票。'));
  } else if (closed()) out.push(el('p', {}, '投票已经截止。投过票才能看到结果，这台设备没有投过。'));
  else out.push(el('p', {}, '投完就能看到结果。'));
  if (API && fail) out.push(el('p', {}, r ? `没能更新：${fail}` : fail, retry()));
  const key = out.map(n => n.textContent).join('\n') + sent.join();
  if (box.dataset.key !== key || !box.childElementCount) { box.dataset.key = key; box.replaceChildren(...out); }
}
function ranking(rows) {
  const top = rows[0][1], tie = n => rows.filter(r => r[1] === n).length > 1;
  const ol = el('ol', { id: 'rk' }, ...rows.map(([id, n]) => {
    const bar = el('i'); bar.style.width = n / top * 100 + '%'; const mine = sent.includes(id), rank = rows.findIndex(r => r[1] === n) + 1;
    return el('li', { className: mine ? 'me' : '' },
      el('span', { className: 'r' }, el('span', { className: 'sr' }, '第 '), String(rank), el('span', { className: 'sr' }, ' 名')),
      el('span', { className: 'n' }, el('a', { href: `demos/${id}/index.html`, target: '_blank' }, el('i', {}, no(id)), name(id)), mine ? el('em', {}, '我投的') : null),
      el('span', { className: 'b', ariaHidden: 'true' }, bar),
      el('span', { className: 'v' }, tie(n) ? el('small', {}, '并列') : null, `${n} 票`));
  }));
  ol.setAttribute('role', 'list'); return ol;
}
/* ---------- 提交弹窗 ---------- */
let typedNote = false;
const warn = t => { $('#err').textContent = ''; $('#err').textContent = t; if (t) $('#err').scrollIntoView({ block: 'nearest' }); };
function openDialog() {
  unblock(); drawTray();
  $('#vf').hidden = false; $('#done').hidden = true; $('#dlg').setAttribute('aria-labelledby', 'dh'); warn('');
  if (!typedNote) $('#note').value = read(NOTE, 'sessionStorage') ?? me?.vote?.note ?? '';
  drawDialog(); $('#dlg').showModal(); $('#dlg').scrollTop = 0;
  $('#dh').focus();
}
function drawDialog() {
  const again = sent.length > 0, end = closed();
  $('#dh').textContent = again ? '修改投票' : '提交投票';
  $('#dl').replaceChildren(...[...picks].sort().map(id => el('li', {}, el('img', { src: `assets/gallery/${id}.jpg`, alt: '' }), el('span', {}, el('i', {}, no(id) + ' '), name(id)))));
  $('#dt').hidden = end; $('#dt').textContent = !again ? '不用登录，直接提交就行。以后用这台设备的同一个浏览器打开，截止前都可以改。' : dirty() ? '提交后会换掉你之前投的。' : '要换方案，先关掉这里，在列表里取消一个，再选新的。';
  $('#note').maxLength = maxNote(); $('#cnt').textContent = `${$('#note').value.length} / ${maxNote()}`;
  if (!busy) $('#send').textContent = again ? '提交修改' : '提交投票';
  $('#send').hidden = end; $('#back').textContent = end ? '关闭' : '再看看';
}
function setBusy(b) { busy = b; $('#send').setAttribute('aria-disabled', b); $('#note').readOnly = b; if (b) $('#send').textContent = '正在提交…'; }

async function submit(ev) {
  ev.preventDefault(); if (busy) return;
  warn(''); seq++; setBusy(true);
  try {
    id ||= readId() || newId();   // 先存好再发：没收到回应时重交，还是同一票
    const again = sent.length > 0, d = await call('vote', { id, picks: [...picks].sort(), note: $('#note').value.trim() });
    adoptPoll(d.poll); adopt(d, true); if (adm) adm.results = d.results;
    typedNote = false; setNote(null); setBusy(false); draw(); done(again);
    if (code || linkCode) load();
  } catch (e) {
    setBusy(false); drawDialog(); warn(e.text + (e.kind === 'offline' ? '你填的都还在，过会儿再点一次提交，不会重复计票。' : ''));
    if (!$('#dlg').open) block(`没有提交成功。${e.text}`);
    load();
  }
}
function done(again) {
  if (!$('#dlg').open) return say(again ? '改好了' : '投好了');
  $('#vf').hidden = true; $('#done').hidden = false; $('#dlg').setAttribute('aria-labelledby', 'okh');
  $('#okh').textContent = again ? '改好了' : '投好了'; $('#okp').textContent = `你投了${quote(sent)}。`;
  $('#okt').textContent = poll.closesAt ? `${day(poll.closesAt)} 截止，在那之前用这台设备随时可以改。` : '截止前用这台设备随时可以改。'; $('#okh').focus(); $('#dlg').scrollTop = 0;
}

/* ---------- 管理 ---------- */
let pending = null, dtDirty = false;
const local = t => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
function drawAdmin() {
  $('#admin').hidden = !adm; $('#entry').hidden = !API || !!adm; if (!adm) return;
  $('#ad-now').textContent = when() + (closed() ? '。成员现在不能投，也不能改。' : '。');
  $('#ad-clear').textContent = closed() ? '重新开放投票' : '清除截止时间'; $('#ad-clear').hidden = !poll.closesAt; $('#ad-stop').hidden = closed();
  if (!dtDirty) $('#ad-dt').value = poll.closesAt ? local(poll.closesAt) : '';
  const all = [...adm.notes].sort((a, b) => b.updatedAt - a.updatedAt), said = all.filter(v => String(v.note ?? '').trim());
  $('#ad-n').textContent = said.length ? `${adm.results.voted} 人已投，${said.length} 人写了理由。不显示是谁写的。` : '还没有人写理由。';
  $('#ad-csv').hidden = !all.length;
  const box = $('#ad-notes'), key = JSON.stringify(said); if (box.dataset.key === key) return; box.dataset.key = key;
  box.replaceChildren(...said.map(v => el('li', {}, el('p', { className: 't' }, String(v.note)), el('p', { className: 'w' }, `选了 ${clean(v.picks).map(id => `${no(id)} ${name(id)}`).join('、')} · ${day(v.updatedAt)}`))));
}
function ask(t, at) { pending = at; $('#ad-q').textContent = t; $('#ad-yes').textContent = '确定截止'; $('#ad-ask').hidden = false; $('#ad-msg').textContent = ''; $('#ad-no').focus(); }
function unask() { pending = null; $('#ad-ask').hidden = true; }
async function deadline(at, ok) {
  if (busy) return; busy = true; seq++; const msg = $('#ad-msg'); msg.textContent = '正在保存…';
  try { const d = await call('admin/deadline', { code, closesAt: at }); adm = d; adoptPoll(d.poll); dtDirty = false; draw(); msg.textContent = ok(); }
  catch (e) { msg.textContent = '没有保存成功。' + e.text; }
  busy = false;
}
const stopNow = () => deadline(Math.floor(now()) - 2000, () => closed() ? '已经截止。' : '截止时间已保存，马上生效。');
$('#ad-save').onclick = () => {
  unask(); const at = new Date($('#ad-dt').value).getTime(), msg = $('#ad-msg');
  if (!at) { msg.textContent = '先选一个日期和时间。'; return $('#ad-dt').focus(); }
  if (at <= now()) return ask('你选的时间已经过了，保存就等于现在截止：成员不能再投，也不能改票。', at);
  deadline(at, () => `已保存，${day(poll.closesAt)} 截止。`);
};
$('#ad-clear').onclick = () => { unask(); deadline(null, () => '投票开放中，没有截止时间。'); };
$('#ad-stop').onclick = () => ask('现在就截止吗？成员将不能再投，也不能改票。之后你还可以重新开放。', 0);
$('#ad-yes').onclick = async () => { const at = pending; unask(); await (at ? deadline(at, () => '已经截止。') : stopNow()); $('#ad-dt').focus({ preventScroll: true }); };
$('#ad-no').onclick = () => { unask(); $('#ad-stop').focus(); };
$('#ad-dt').oninput = () => { dtDirty = true; unask(); };
$('#ad-csv').onclick = () => {
  // 以 = + - @ 等开头的内容，表格软件会当公式执行，前面加单引号挡住
  const cell = v => { let s = String(v ?? ''); if (/^\s*[=+\-@＝＋－＠|]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const stamp = t => local(t).replace('T', ' '), n = Math.max(max(), ...adm.notes.map(v => v.picks.length));
  const rows = [['提交时间', ...Array.from({ length: n }, (_, i) => `选择 ${i + 1}`), '理由'], ...adm.notes.map(v => [stamp(v.updatedAt), ...Array.from({ length: n }, (_, i) => v.picks[i] ? `${no(v.picks[i])} ${name(v.picks[i])}` : ''), v.note])];
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' }));
  const a = el('a', { href: url, download: `投票明细-${local(Date.now()).slice(0, 10)}.csv` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1e4);
};

const openEntry = on => { $('#ad-open').setAttribute('aria-expanded', on); $('#af').hidden = !on; $('#ad-err').textContent = ''; $('#adc').value = ''; $('#adc').removeAttribute('aria-invalid'); };
$('#ad-open').onclick = () => { openEntry($('#af').hidden); if (!$('#af').hidden) $('#adc').focus(); };
$('#af').onsubmit = async ev => {
  ev.preventDefault(); if (busy) return;
  const inp = $('#adc'), err = $('#ad-err'), b = $('#ad-in'), c = normal(inp.value), bad = t => { err.textContent = t; inp.setAttribute('aria-invalid', 'true'); inp.focus(); };
  err.textContent = ''; inp.removeAttribute('aria-invalid');
  if (!c.includes('-')) return bad(c ? `管理员码是 8 位，你填了 ${c.length} 位。` : '先填管理员码。');
  busy = true; seq++; b.setAttribute('aria-disabled', 'true'); b.textContent = '正在登录…';
  try { const d = await call('me', { code: c }); setCode(c); linkCode = ''; adm = d; adoptPoll(d.poll); openEntry(false); draw(); goTo('#admin'); }
  catch (e) { e.kind === 'bad_code' ? bad(e.text) : err.textContent = e.text; }
  busy = false; b.setAttribute('aria-disabled', 'false'); b.textContent = '登录';
  if (!poll || (id && !me)) load();
};
$('#ad-out').onclick = () => { setCode(''); adm = null; dtDirty = false; unask(); $('#ad-msg').textContent = ''; draw(); $('#ad-open').focus(); say('已退出管理'); load(); };

/* ---------- 事件 ---------- */
list.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (b) toggle(b.dataset.pick); });
const tabs = document.querySelectorAll('[data-f]');
tabs.forEach(b => b.onclick = () => { filter = b.dataset.f; tabs.forEach(x => x.setAttribute('aria-pressed', x === b)); drawCards(); });
$('#go').onclick = () => { if (closed()) return goTo('#results'); if (!overLimit()) openDialog(); };
$('#golink').onclick = e => { if (overLimit()) e.preventDefault(); };
$('#undo').onclick = () => { picks = new Set(sent); touched = false; unblock(); savePicks(); draw(); say('已恢复成你提交过的选择'); $('#go').focus(); };
$('#vf').onsubmit = submit; $('#back').onclick = $('#ok').onclick = () => { if (!busy) $('#dlg').close(); };
$('#see').onclick = () => { $('#dlg').close(); goTo('#results'); };
$('#dlg').addEventListener('cancel', e => { if (busy) e.preventDefault(); });
$('#note').oninput = () => { typedNote = true; setNote($('#note').value); drawDialog(); };
addEventListener('hashchange', () => { if (readHash()) { draw(); load(); } });
new ResizeObserver(size).observe($('#tray'));
if (API) {
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !busy && Date.now() - loadedAt > 3e4) load(); });
  addEventListener('online', () => { if (fail) load(); });
  setInterval(() => { if (adm && !document.hidden && !busy) load(); }, 15000);   // 管理员的实时结果
}
if (API && !id) write(KEYS.sent, null);   // 邀请码时期留下的
readHash(); savePicks(); draw(); load();
})();
