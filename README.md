# 社团门户 · 风格图册

为计算机 / AI 学生社团的门户网站做的 16 个风格演示。同一份内容，16 种做法，用来挑选正式网站的方向。

**在线浏览和投票：** https://vote.bzf.qzz.io/ （备用浏览地址：https://felixfu1213.github.io/club-portal-styles/ ）

> 这是选型用的演示，不是正式网站。成员数、大事记、通知、新闻和项目都是虚构示例，与任何同名组织无关。

## 目录

| 位置 | 内容 |
|---|---|
| `index.html` | 选型图册首页 |
| `demos/` | 16 个演示，每个文件夹是一个独立页面 |
| `assets/content.js` | 所有演示共用的示例内容 |
| `assets/gallery/` | 图册的封面、动态预览和文案（`data.js`） |
| `assets/refs/` | 真实参考站的缩略图 |
| `assets/fonts/`、`assets/vendor/` | 本地字体与 3D / 动画库 |
| `docs/` | 制作规范、概念说明和各模型的原始提案 |
| `tools/` | 截图自检与预览录制脚本 |
| `vote/` | 投票服务（Cloudflare Worker + D1），说明见 [vote/README.md](vote/README.md) |

## 本地使用

不需要安装或联网，直接双击 `index.html`。

自检脚本需要 Node 和 Chrome，录制预览还需要 ffmpeg：

```bash
npm install
node tools/shot.mjs demos/01-gradient-landscape     # 截图、报错、横向溢出、帧率，输出到 shots/
node tools/preview.mjs demos/01-gradient-landscape  # 重录图册封面和动态预览
```

## 改内容

大事记、通知、项目、新闻改 `assets/content.js`，演示会一起更新。少数演示里有写死的图形文字（印章、屏幕、网页标题），改社名时需要在 `demos/` 里一并搜索替换。改完用上面的脚本检查一遍。

## 致谢与许可

- 15 号演示的版式参考 [Hack Club](https://hackclub.com/)，16 号参考 [Cal Hacks](https://www.calhacks.io/)。文案与图形均为重新创作，未使用对方素材，与两者没有隶属或合作关系。
- `assets/refs/` 中的缩略图版权归各网站所有，仅用于标注设计参考来源。
- 字体与代码库的许可见 `assets/fonts/licenses/` 和 `assets/vendor/licenses/`。GSAP 使用其[标准许可](https://gsap.com/standard-license)。
