/* 所有演示站共用的示例内容（计算机 / AI 社团）。全部为虚构占位，换成真实社团信息时只改这一个文件。 */
window.CLUB = {
  name: "开源社",
  en: "OPEN SOURCE",
  kind: "计算机与人工智能学生社团",
  slogan: "越过阈值，开始思考。",
  intro: "一群学生在这里训练模型、写系统、造机器人，也拆开黑箱看看里面。不问专业，只问你想让机器学会什么。",
  founded: 2019,
  stats: [
    { label: "成员", value: 128 },
    { label: "开源项目", value: 46 },
    { label: "技术分享", value: 73 },
    { label: "显卡", value: 8 }
  ],
  // 大事记
  timeline: [
    { year: 2019, date: "2019.09", title: "七个人与一台旧服务器", text: "开源社在旧实验楼 304 成立。第一台服务器是从报废清单里救回来的。" },
    { year: 2020, date: "2020.05", title: "线上读论文", text: "每周一篇，连续 30 周。第一次直播讲 Transformer，来了 400 人。" },
    { year: 2021, date: "2021.10", title: "第一届「开源之夜」黑客松", text: "18 支队伍，24 小时，机房空调坏了两次，作品一个没少。" },
    { year: 2022, date: "2022.07", title: "走出校园", text: "机械臂作品《握手》参加青年创客展，拿到最佳交互奖。" },
    { year: 2023, date: "2023.11", title: "算力小屋启用", text: "8 张显卡、一套排队系统，全校学生凭学号就能提交训练任务。" },
    { year: 2024, date: "2024.04", title: "48 小时 AI 马拉松", text: "31 支队伍、4 所高校，凌晨三点的走廊比白天还亮。" },
    { year: 2025, date: "2025.12", title: "百人社团", text: "成员突破 100 人，新增具身智能组与 AI 安全组。" },
    { year: 2026, date: "2026.10", title: "开源·开放日", text: "46 个开源项目同时展出，那台旧服务器被放进了玻璃柜，还在运行。" }
  ],
  // 重要通知 level: urgent | important | normal
  notices: [
    { date: "2026.12.24", level: "urgent", title: "算力小屋寒假停机维护", text: "1 月 12 日 0:00 起停机 48 小时，请提前保存检查点并导出数据。" },
    { date: "2026.12.20", level: "important", title: "春季招新报名开启", text: "开放算法、系统、具身智能、AI 安全、设计五个方向，零基础可报，截止 2 月 28 日。" },
    { date: "2026.12.15", level: "normal", title: "年度项目算力申请", text: "单项最高 500 卡时，请在 12 月 31 日前提交一页纸说明。" },
    { date: "2026.12.08", level: "normal", title: "论文共读会换教室", text: "本周三起改到旧实验楼 304，19:00 开始，自带电脑。" }
  ],
  // 社团项目（url 为占位）
  projects: [
    { name: "握手", en: "HANDSHAKE", type: "具身智能", year: 2022, desc: "看一遍就会模仿你动作的六轴桌面机械臂。", url: "#handshake" },
    { name: "小源", en: "SRC-1B", type: "语言模型", year: 2025, desc: "从零训练、完全开源的校园问答小模型。", url: "#src-1b" },
    { name: "透明脑", en: "GLASSBOX", type: "可解释性", year: 2026, desc: "把神经元激活画成可以走进去的地图。", url: "#glassbox" },
    { name: "排队侠", en: "QUEUEMAN", type: "系统", year: 2023, desc: "让 128 个人公平共用 8 张显卡的调度器。", url: "#queueman" },
    { name: "课表炼金术", en: "ALCHEMIST", type: "应用", year: 2024, desc: "五秒生成一张没有早八的课表。", url: "#alchemist" },
    { name: "回声", en: "ECHO", type: "语音", year: 2026, desc: "能听懂十一种方言的离线语音助手。", url: "#echo" }
  ],
  // 新闻
  news: [
    { date: "2026.12.18", tag: "获奖", title: "《透明脑》入围高校 AI 创新展年度十佳", text: "三人小组、十四个月，让模型的每一次犹豫都看得见。" },
    { date: "2026.12.02", tag: "活动", title: "冬季黑客松：一夜之间诞生 21 个智能体", text: "规则只有一条：必须在天亮前跑起来。" },
    { date: "2026.11.16", tag: "开源", title: "小源 SRC-1B 权重与训练日志全部公开", text: "包括失败的那 17 次训练。" },
    { date: "2026.10.25", tag: "开放日", title: "46 个项目，一天，三千名访客", text: "开放日全记录，附全部项目源代码。" }
  ],
  contact: { place: "旧实验楼 304", mail: "hello@example.com", time: "每周三 19:00 论文共读" }
};
