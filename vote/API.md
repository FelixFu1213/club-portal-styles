# 投票接口约定

线上地址 https://vote.bzf.qzz.io ，图册页面与接口同域。请求和响应都是 JSON，时间是毫秒时间戳。

规则：打开页面就能投，不需要登录或邀请码；选 1–3 个；截止前同一台设备可以改票；投过票才能看到结果；理由选填，最多 200 字，只有管理员能看到。

`id`：浏览器生成的随机编号，32 位小写十六进制（16 字节 `crypto.getRandomValues`），存在 localStorage，只用来认出同一台设备。
`code`：管理员码，8 位，显示为 `ABCD-EFGH`，大小写、空格、连字符不影响。管理员链接形如 `https://vote.bzf.qzz.io/#code=ABCD-EFGH`。

## GET /api/poll

公开。`{ "open": true, "closesAt": 1767225600000 | null, "maxPicks": 3, "maxNote": 200, "voted": 12 }`

## POST /api/me

- `{ "id": "…" }` → `{ "role": "voter", "vote": null | { "picks": ["02-synth-bench"], "note": "", "updatedAt": 0 }, "results": null | Results, "poll": Poll }`
- `{ "code": "ABCD-EFGH" }` → `{ "role": "admin", "results": Results, "notes": [{ "picks": [...], "note": "", "updatedAt": 0 }], "poll": Poll }`

## POST /api/vote

`{ "id": "…", "picks": ["02-synth-bench"], "note": "喜欢旋钮" }` → 与投票人的 `/api/me` 相同。同一个 `id` 重复提交即改票。

## POST /api/admin/deadline

`{ "code": "<管理员码>", "closesAt": 1767225600000 | null }` → 与管理员的 `/api/me` 相同。`null` 表示不设截止时间；过去的时间即立刻截止。

## Results

`{ "voted": 12, "counts": { "02-synth-bench": 7 } }`，没有票的方案不出现。

## 错误

非 2xx，形如 `{ "error": "bad_code", "message": "……" }`，`message` 可直接显示。

| HTTP | error | 情况 |
|---|---|---|
| 400 | `bad_request` | 参数不对 |
| 401 | `bad_code` | 管理员码不对 |
| 403 | `closed` | 投票已截止 |
| 403 | `full` | 总票数到上限（2000） |
| 429 | `slow_down` | 请求太频繁 |
