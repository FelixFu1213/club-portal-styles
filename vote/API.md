# 投票接口约定

线上地址 https://vote.bzf.qzz.io ，图册页面与接口同域。请求和响应都是 JSON，时间是毫秒时间戳。

规则：一人一个邀请码；选 1–3 个；截止前可改票；投过票才能看到结果；理由选填，最多 200 字，只有管理员能看到。

## GET /api/poll

公开。`{ "open": true, "closesAt": 1767225600000 | null, "maxPicks": 3, "maxNote": 200, "voted": 12, "invited": 36 }`

## POST /api/me

`{ "code": "ABCD-EFGH" }`

- 成员：`{ "role": "voter", "vote": null | { "picks": ["02-synth-bench"], "note": "", "updatedAt": 0 }, "results": null | Results, "poll": Poll }`
- 管理员：`{ "role": "admin", "results": Results, "notes": [{ "picks": [...], "note": "", "updatedAt": 0 }], "poll": Poll }`

## POST /api/vote

`{ "code": "ABCD-EFGH", "picks": ["02-synth-bench"], "note": "喜欢旋钮" }` → 与成员的 `/api/me` 相同。重复提交即改票。

## POST /api/admin/deadline

`{ "code": "<管理员码>", "closesAt": 1767225600000 | null }` → 与管理员的 `/api/me` 相同。`null` 表示不设截止时间；设为过去的时间即立刻截止。

## Results

`{ "voted": 12, "counts": { "02-synth-bench": 7, "09-manga-tunnel": 5 } }`，没有票的方案不出现。

## 错误

非 2xx，形如 `{ "error": "bad_code", "message": "邀请码不对，检查一下有没有输错。" }`，`message` 可直接显示。

| HTTP | error | 情况 |
|---|---|---|
| 400 | `bad_request` | 参数不对 |
| 401 | `bad_code` | 邀请码不存在 |
| 403 | `closed` | 投票已截止 |
| 403 | `forbidden` | 不是管理员 |
| 429 | `slow_down` | 请求太频繁 |

## 邀请码

8 位，字母表 `23456789ABCDEFGHJKMNPQRSTUVWXYZ`，显示为 `ABCD-EFGH`。大小写、空格和连字符不影响。专属链接形如 `https://vote.bzf.qzz.io/#code=ABCD-EFGH`；放在 `#` 后面，不会进服务器日志。
