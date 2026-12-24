# 演示站制作规范（所有制作者必读）

客户是**计算机 / 人工智能方向的学生社团**。视觉隐喻应当和计算、模型、系统沾得上边，但不要落入「蓝色大脑 + 电路板 + 二进制雨」的俗套。

目标：给客户挑「风格」。每个演示站是一个完整、能滚动/能玩的单页，让人 5 秒内记住它和别人哪里不同。

## 交付
- 只写你负责的 `demos/<编号-名称>/index.html`（可在同目录加 css/js 文件）。**不要改动 assets/、docs/、tools/ 或别人的 demos/。**
- 必须直接双击 (`file://`) 就能运行：不用 `type="module"`、`import`、`fetch`、CDN、外部图片或外部模型。全部视觉用代码生成（几何体、着色器、Canvas、SVG、CSS）。

## 可用资源（路径相对 demos/xx/）
- `../../assets/content.js` → `window.CLUB`（社团示例内容，先读它；所有文案从这里取，可少量补充氛围文案，不要编造新的"事实"）
- `../../assets/vendor/three.bundle.js` → `window.THREE`（r188，已并入 EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass, OrbitControls, RoomEnvironment, RoundedBoxGeometry, MarchingCubes, Reflector, CSS3DRenderer/Object, CSS2DRenderer/Object, Line2 系列, BufferGeometryUtils, MeshSurfaceSampler, SimplexNoise, ImprovedNoise）
- `../../assets/vendor/motion.bundle.js` → `gsap, ScrollTrigger, SplitText, Draggable, MotionPathPlugin, Lenis`
- `../../assets/vendor/cannon.bundle.js` → `CANNON`（cannon-es 物理）
- `../../assets/fonts/fonts.css` → 本地字体，可用的 font-family 见该文件顶部注释。中文字体按 unicode-range 分包，画到 Canvas 前要先 `await document.fonts.load('900 64px "Noto Serif SC"', '要画的字')`。

## 内容硬要求
1. 首屏：社团名、口号、进入感。2. 大事记（8 条全部）。3. 重要通知（4 条，紧急的一眼可见）。4. 项目（6 个，都是可点链接）。5. 新闻（4 条）。6. 页脚联系方式。
- 有一个始终可达的导航，能跳到四个板块。
- 四个板块都要用这个概念**独有**的方式呈现，不能是换皮的等宽卡片网格。
- 3D 必须承载内容或导航，并对滚动/指针有反应；不能只是背景里自转的装饰。

## 质量硬要求
- 正文可读：中文正文 ≥15px，对比度 ≥4.5:1；文字压在 3D 上时要有可靠的底。
- 1440×900 与 390×844 两种尺寸都能用，无横向溢出，文字不重叠、不被裁。
- 动画基于时间(delta)；DPR 上限 1.75；页面隐藏时停渲染；`prefers-reduced-motion` 下给静态或弱动效版本。
- 不劫持滚轮到没法正常滚动；键盘能聚焦链接；控制台零报错。
- WebGL 创建失败时，内容仍完整可读。
- 首屏在 2 秒内必须出现有效画面，不要做长 loading。
- 避免：紫蓝渐变 + 玻璃卡片 + 漂浮粒子；居中大标题 + 两个按钮 + 三列卡片；无意义的英文小标签堆砌；emoji 当图标。

## 自检（必须做）
`node tools/shot.mjs demos/<你的目录>` 会在 `shots/<目录名>/` 输出桌面若干滚动位置与手机截图，并打印控制台报错、横向溢出和帧率。**逐张看图**，修到满意为止，至少迭代两轮。

## 其他约定
- 页脚放一个低调的「← 返回风格图册」链接，指向 `../../index.html`。
- `<title>` 写成「风格名 · 开源社」。
- 不要在页面上署模型名。不要出现真实学校、真实品牌、真实人物。
- 项目链接的 `url` 是占位锚点；点击时在页内给出该项目的展开/定位反馈即可。
- 完成标准不是"功能齐了"，而是截图放在 12 张里仍然能被一眼挑出来。
