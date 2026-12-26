# 投票服务

Cloudflare Worker + D1。投票页（源文件 `vote/page/index.html`）和接口都在 https://vote.bzf.qzz.io ，规则与接口见 [API.md](API.md)。

## 怎么投

打开页面就能投，不用登录。浏览器会生成一个随机编号，只用来认出同一台设备，方便改票；换设备或清除浏览器数据后可以再投一次，这是有意放宽的。总票数上限 2000，同一 IP 每分钟最多 120 次请求。

管理员码在 `private/admin.txt`（不进仓库），可以看结果和理由、设截止时间、下载 CSV。换码运行 `npm run admin-code`。

## 部署

```bash
npm install
cp .env.example .env      # 填 Cloudflare 账号 ID
npx cf auth login         # 只需一次
npm run deploy            # 把投票页和上一级的模板、素材一起打包上传
```

改了投票页、`assets/` 或模板后重新运行 `npm run deploy`。仓库根目录的 `index.html` 是 GitHub Pages 上的模板库首页，由推送触发更新，不会进投票站。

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

测试需要一个空的本地数据库，并写入测试管理员码 `ADMN5555` 的 SHA-256。脚本拒绝对线上地址运行。
