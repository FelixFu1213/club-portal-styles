# 投票服务

Cloudflare Worker + D1。图册页面和接口都在 https://vote.bzf.qzz.io ，规则与接口见 [API.md](API.md)。

## 邀请码

- `private/invites.csv`：成员邀请码和专属链接，每人发一个；最后一列可以记下发给了谁。
- `private/admin.txt`：管理员码。用它登录图册页面可以看结果和理由、设截止时间、下载 CSV。

`private/` 不进仓库。数据库里只有邀请码的 SHA-256。谁拿着这份名单，理论上就能查出某个码投了什么，请妥善保管。

## 部署

```bash
npm install
cp .env.example .env      # 填 Cloudflare 账号 ID
npx cf auth login         # 只需一次
npm run deploy            # 把上一级的图册一起打包上传
```

改了图册或演示后重新运行 `npm run deploy`。GitHub Pages 由推送触发，两边互不影响。

## 重新开始一轮

先在图册的管理区下载 CSV 留底，再清空票数（无法恢复）：

```bash
npx cf d1 raw <数据库ID> --sql "DELETE FROM votes"
```

## 本地测试

```bash
npx cf d1 migrations apply <数据库ID> --local
npm run dev
npm run test:api -- http://localhost:5173
```

测试需要一个空的本地数据库，并写入 `tests/api.mjs` 顶部列出的 4 个测试码的哈希。脚本拒绝对线上地址运行。
