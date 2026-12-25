import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

// 账号 ID 从环境变量 CLOUDFLARE_ACCOUNT_ID 读取，见 README.md
export default defineConfig({
  worker: {
    name: "club-vote",
    entrypoint,
    compatibilityDate: "2026-12-17",
    domains: ["vote.bzf.qzz.io"],
    workersDev: false,
    assets: { runWorkerFirst: ["/api/*"], notFoundHandling: "none" },
    env: {
      DB: bindings.d1({ id: "8edb1802-8799-4bf3-a90e-de467bdb0ddb", name: "club-vote" }),
      // 同一出口 IP 每分钟 120 次：校园网多人共用 IP 也够用，挡得住刷票脚本
      LIMITER: bindings.rateLimit({ namespace: "1001", simple: { limit: 120, period: 60 } }),
    },
    observability: { enabled: true, traces: { enabled: true } },
  },
});
