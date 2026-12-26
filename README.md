# 网站模板库

16 个做好的社团网站模板，都是纯静态页面：下载后双击就能打开，不用构建，也不用联网。它们共用一份内容文件，文字改一次，换哪个模板都能用。

**在线浏览：** https://felixfu1213.github.io/club-portal-styles/

> 模板里的社团、成员数、大事记、通知、新闻和项目都是虚构示例，与任何同名组织无关。

[![全部模板的首屏截图](docs/overview.jpg)](https://felixfu1213.github.io/club-portal-styles/)

## 模板

| 模板 | 气质 | 适合 | 技术 |
|---|---|---|---|
| [01 梯度山水](https://felixfu1213.github.io/club-portal-styles/demos/01-gradient-landscape/index.html) | 东方 · 沉静 | 想要东方气质，又要讲清 AI | Three.js |
| [02 模型合成器](https://felixfu1213.github.io/club-portal-styles/demos/02-synth-bench/index.html) | 工业 · 极客 | 硬件、机器人、动手派社团 | Three.js |
| [03 活字 · Token](https://felixfu1213.github.io/club-portal-styles/demos/03-type-tokens/index.html) | 东方 · 理性 | 重文字、想要克制高级感 | Three.js |
| [04 活体阈值](https://felixfu1213.github.io/club-portal-styles/demos/04-living-threshold/index.html) | 先锋 · 压迫感 | 想要最强视觉冲击、招新造势 | WebGL |
| [05 折页计划](https://felixfu1213.github.io/club-portal-styles/demos/05-folded-zine/index.html) | 独立出版 · 手作 | 活动多、想做周边和印刷物 | Three.js |
| [06 社团剖面馆](https://felixfu1213.github.io/club-portal-styles/demos/06-section-house/index.html) | 建筑 · 精致 | 故事多、想让人慢慢逛 | Three.js、GSAP |
| [07 注意力织机](https://felixfu1213.github.io/club-portal-styles/demos/07-attention-loom/index.html) | 织物 · 数据 | 项目与活动关联紧密 | Three.js |
| [08 机房夜班](https://felixfu1213.github.io/club-portal-styles/demos/08-night-server-room/index.html) | 叙事 · 怀旧硬核 | 叙事感强，偏系统和后端 | Three.js |
| [09 本社正在放送](https://felixfu1213.github.io/club-portal-styles/demos/09-manga-tunnel/index.html) | 漫画 · 热血 | 面向新生招新，气氛热闹 | Three.js |
| [10 像素实验室](https://felixfu1213.github.io/club-portal-styles/demos/10-voxel-lab/index.html) | 游戏 · 可爱 | 轻松友好，适合新生第一眼 | Three.js |
| [11 潜空间星图](https://felixfu1213.github.io/club-portal-styles/demos/11-latent-atlas/index.html) | 学术 · 浪漫 | 偏研究、论文氛围，内容会越积越多 | Three.js |
| [12 调度室](https://felixfu1213.github.io/club-portal-styles/demos/12-dispatch-room/index.html) | 车间 · 有重量 | 通知频繁，要求一眼看到 | Three.js |
| [13 退火炉](https://felixfu1213.github.io/club-portal-styles/demos/13-annealing-kiln/index.html) | 器物 · 高级感 | 想要安静、耐看、有收藏感 | Three.js |
| [14 暗房放映厅](https://felixfu1213.github.io/club-portal-styles/demos/14-darkroom-cinema/index.html) | 电影 · 编辑部 | 有大量活动照片、偏影像 | Three.js |
| [15 贴纸俱乐部](https://felixfu1213.github.io/club-portal-styles/demos/15-sticker-club/index.html) | 温暖 · 手账 | 活动照片多，想突出人和社区氛围 | Three.js、GSAP |
| [16 一路下潜](https://felixfu1213.github.io/club-portal-styles/demos/16-descent/index.html) | 绘本 · 冒险 | 办黑客松、大型活动，想讲一段旅程 | Three.js |

## 使用

只取一个模板（约 43 MB，主要是中文字体），把 `01-gradient-landscape` 换成想要的那个：

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/FelixFu1213/club-portal-styles.git my-site
cd my-site
git sparse-checkout set demos/01-gradient-landscape assets/fonts assets/vendor
```

然后打开 `demos/01-gradient-landscape/index.html`。目录结构不要动，模板按相对路径找字体和内容。发布时把整个文件夹传到任意静态托管即可。

## 目录

| 位置 | 内容 |
|---|---|
| `index.html` | 模板库首页（GitHub Pages） |
| `demos/` | 模板，每个文件夹是一个独立页面 |
| `assets/content.js` | 所有模板共用的示例内容 |
| `assets/gallery/` | 封面、手机截图、动态预览、模板信息（`data.js`）和首页样式脚本 |
| `assets/refs/` | 真实参考站的缩略图 |
| `assets/fonts/`、`assets/vendor/` | 本地字体与 3D / 动画库 |
| `docs/` | 制作规范、概念说明、各模型的原始提案，以及上面的总览图 |
| `tools/` | 截图自检、录制预览、手机截图与总览拼图脚本 |
| `vote/` | 社团成员选型投票站 https://vote.bzf.qzz.io/ ，说明见 [vote/README.md](vote/README.md) |

## 加模板

1. 在 `demos/` 新建 `编号-名称/index.html`，制作要求见 [docs/BRIEF.md](docs/BRIEF.md)。
2. 在 `assets/gallery/data.js` 的 `DEMOS` 里加一项，首页的列表和筛选会自动更新。
3. 用下面的脚本检查并生成素材，再更新上面的模板表。

脚本需要 Node 和 Chrome，录制预览还需要 ffmpeg：

```bash
npm install
node tools/shot.mjs demos/01-gradient-landscape     # 截图、报错、横向溢出、帧率，输出到 shots/
node tools/preview.mjs demos/01-gradient-landscape  # 录制封面和动态预览
node tools/mobile.mjs 01-gradient-landscape         # 截手机首屏
node tools/overview.mjs                            # 用封面重新拼 README 总览图
```

## 改内容

大事记、通知、项目、新闻改 `assets/content.js`，所有模板会一起更新。少数模板里有写死的图形文字（印章、屏幕、网页标题），改社名时需要在 `demos/` 里一并搜索替换。改完用上面的脚本检查一遍。

## 致谢与许可

- 15 号模板的版式参考 [Hack Club](https://hackclub.com/)，16 号参考 [Cal Hacks](https://www.calhacks.io/)。文案与图形均为重新创作，未使用对方素材，与两者没有隶属或合作关系。
- `assets/refs/` 中的缩略图版权归各网站所有，仅用于标注设计参考来源。
- 字体与代码库的许可见 `assets/fonts/licenses/` 和 `assets/vendor/licenses/`。GSAP 使用其[标准许可](https://gsap.com/standard-license)。
