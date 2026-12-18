# 自动化新功能：运行手册与台账

> 这是「三十分钟一盯」自动化的运行手册和台账。每次运行先完整读本文件，再动手。
> 第一到五节是契约和速览，不要改动；每次只更新第六（待办）、七（进行中）、八（已完成记录）节。

## 一、运行契约（每次都必须遵守）

1. **每次交付一个新功能**：用户可见的新能力（新的页面 / 模式 / 工具 / 数据）。优化、重构、改样式、补文档、只修 bug 都**不算**新功能，不能拿来充数。范围可以缩小成一个能独立使用的小功能，但不能没有，也不能只做一半不提交。
2. **不请示用户**：不提问、不等待确认、不使用提问类工具；自己决策，并把决策写进第八节的记录里。
3. **只在本地操作，不碰互联网**：
   - 不 `git push` / `fetch` / `pull`，不调用任何 GitHub 相关工具或 `gh` 命令，不读写 GitHub 上的任何东西；
   - 不访问任何外网地址：不 curl、不联网搜索、不抓网页、不 `npm install`、不调用真实的大模型或翻译接口；
   - 允许的本机回环服务：`127.0.0.1` 上的静态服务器、`tools/mock-llm.js` 模拟接口。用完必须停掉。
4. **合规合法**：
   - 项目是 GPL-3.0，新代码沿用同一许可；不引入来源不明、或许可不兼容的第三方代码、词表、词典数据；
   - 不嵌入受版权保护的内容（现代诗文、名家译文、歌词、付费词表等），不抓取任何网站数据；需要数据时自己编写小规模、事实性的数据，并在记录里注明「自编数据」；
   - 不提交任何密钥、口令、个人隐私数据；不做规避技术措施的功能；
   - 遵守 `docs/DEVELOPMENT.md` 的代码规范：`var` 与函数声明、驼峰命名、CSS 类名用连字符、不加无意义注释、不引入未确认的第三方库、界面不使用表情符号（发音按钮除外）、按钮文字不换行。
5. **git 纪律**（提交身份沿用仓库现有的 git 配置；不切换、不修改 git 或 gh 的账号设置）：
   - 自动化只在分支 `auto/features` 上提交；
   - 只用 `git add <本次改动的具体文件>` 再 `git commit`；禁止 `push`、`reset --hard`、`clean`、`stash`、`checkout -- <文件>`、rebase 等会丢改动或联外的操作；
   - 一次运行一个提交，提交信息格式 `feat(范围): 功能名`，正文写清楚做了什么、怎么验证的。
6. **不破坏现有功能**：不删除、不重写已有功能；提交前跑完第四节的全部验证。
7. **不磨洋工**：先读第二节「项目速览」，不要重复调研已知信息；`tools/` 里已有的工具直接用，不要重造。实现并验证通过后就结束，不要为了凑时间做无关的优化。
8. **时间盒**：单次运行目标在 25 分钟内完成。预估做不完的大功能，拆成能独立使用的小功能，本次只做第一片，剩下的写回待办。

## 二、项目速览

- **形态**：纯静态单页应用，原生 HTML / CSS / JS，无框架、无构建。仓库根目录就是 GitHub Pages 的站点目录；`www/` 是 Capacitor（安卓）和 Electron（EXE）使用的副本，根目录的改动要同步过去。
- **入口与结构**：`index.html`（页面骨架。每个标签页是一个 `.tab-content`，默认 `display:none`，由 `switchTab()` 切换）；`js/app.js`（主逻辑。全局函数 + 内联 `onclick`，文件整体缩进 4 格、带 BOM，风格是 `var` + 函数声明）；`js/literature.js`（诗词页，一整套 `lit*` 函数）；`data/cet6-words.js`（`var EMBEDDED_VOCABULARY = [{word, phonetic, pos, definition, example}, ...]`，5053 条，全小写单词，不含最基础的常用词）。
- **样式**：`css/tokens-base.css`（设计变量）、`css/components.css`、`css/style.css`（主样式；底栏图标的 `.img-iNN` 也在这里声明）、`css/word-utilities.css`、`css/literature.css`。
  - 常用类：`.card` `.btn` `.btn-primary` `.btn-outline` `.btn-ghost` `.btn-sm` `.btn-danger` `.input` `.textarea` `.filter-chip`（加 `.active` 表示选中）`.word-list-item` `.progress-bar > .progress-fill` `.toast`。
  - 常用变量：`--primary`（橄榄绿 #5a6b3a）`--primary-dark` `--danger` `--success` `--text` `--text-secondary` `--text-tertiary` `--border` `--r-sm` `--r-md` `--r-lg`。
  - 布局是手机宽度单栏（`.wd1` 最宽 420px，内容区约 332px 宽），底栏是 `.wd1-tabbar`，每个标签是 `.wd1-tabbar button`，图标用 `.tb-icon` + `img-i01`…`img-i30`（图片在 `theme-images/`，手绘棕色线条风格）。共 37 种浅色背景主题，设置页可切换。
- **可复用的全局函数**（`js/app.js`）：`$(id)`；`showToast(msg, 'info' | 'success' | 'error')`；`switchTab(tab)`；`showWordDetail(word)` / `closeWordDetail()`（关闭时会调用钩子 `onWordDetailClosed()`）；`speakWord(文本)`（最多读 500 字符）；`startReviewMode(mode, 自定义词条数组, 显示名)` / `exitReviewMode()`；`getDifficulty(word)`；`shuffle(arr)`；`saveData()`。
- **全局状态**：`vocabulary`（词条数组）、`errorWords`（对象数组，含 `word / phonetic / pos / definition / example / difficulty / time / count`）、`masteredWords`、`favoriteWords`（字符串数组），持久化在 `localStorage['cet6_data']`。其它键：`cet6_settings`、`cet6_notes`、`cet6_checkin`、`cet6_custom_vocab`、`cet6_literature`（诗词页作品）、`cet6_ai_settings`（翻译服务配置，**含密钥，绝不能进备份、导出或提交**）。
- **诗词页**（`js/literature.js`）：`litLemma(token)` 把英文词还原成词库原形（复数、时态、进行时、副词、不规则形式）；`litAnalyze(work)` 统计一篇作品里的六级词汇；`litWorks` 是作品数组；`renderLiterature()` 渲染诗词页。
- **新增标签页的做法**（照诗词页做即可）：`index.html` 里加 `<div id="xxx" class="tab-content">` 和底栏按钮 `<button data-tab="xxx" onclick="switchTab('xxx')">`，在 `app.js` 的 `switchTab()` 末尾加一行进入该页时的渲染调用；新逻辑放在独立的 `js/xxx.js`，在 `app.js` 之后引入。底栏已有 8 个标签，再加会很挤，优先考虑放进现有页面。
- **安全渲染**：来自用户输入或模型输出的文本一律用 `textContent` 构建 DOM，不要拼进 `innerHTML`。
- **同步 `www/`**：`www/js`、`www/css` 与根目录的同名文件直接复制。`www/index.html` 与根目录有一处既有差异（`recallInput` 输入框的布局），**不能整文件覆盖**，要把对根目录 `index.html` 的每一处改动原样施加过去，最后用 `diff` 确认两边只差那一处。
- **无 CSP 限制**；`sw.js` 是直通模式（不缓存），新增文件不用改它。
- **已知的历史情况**（不要当成新功能来做）：`#spell`、`#quiz` 两个页面在 DOM 里但没有底栏入口；「关于」卡片写的是 v1.0；词库实际 5053 词而部分文案写 5023。

## 三、本地验证工具（`tools/`）

| 命令 | 用途 |
|---|---|
| `node tools/test-matcher.js` | 词形还原单测，用真实词库跑，并校验源码里的不规则表与生成器一致 |
| `node tools/cdp.js <scenario.js>` | 无头 Chrome / Edge 驱动（默认打开 `http://127.0.0.1:8765/index.html`，400px 手机视口） |
| `node tools/cdp.js tools/scenes/smoke.js` | 回归冒烟：全部标签页可打开、底栏图标在、诗词页完整走一遍 |
| `node tools/mock-llm.js 8766` | 模拟 OpenAI 兼容接口，验证翻译类功能，不产生费用 |

- scenario 是一个导出 `async function(api)` 的文件。`api.check(name, cond, detail)` 断言；`api.ev(js)` 在页面里执行表达式并返回结果；`api.click(selector)`、`api.type(selector, text)`、`api.shot(name, fullPage)`、`api.sleep(ms)`、`api.resize(w, h)` / `api.restore()`。结束时打印 `RESULT` 行，断言失败或页面出现未捕获异常时退出码为 1。
- 静态服务器：在仓库根目录执行 `python -m http.server 8765 --bind 127.0.0.1`，用完必须停掉。端口被占就换一个，并用 `--url=` 指给 `tools/cdp.js`。
- mock 接口的模式：在地址里写 `http://127.0.0.1:8766/<模式>`，模式有 `ok` `fenced` `strings` `reordered` `flaky` `partial` `notemp` `auth` `badmodel` `rate` `nocontent` `slow`；`GET /log` 看请求日志，`GET /reset` 清空。
- 截图默认存到系统临时目录的 `cet6-shots` 下，用读图工具亲眼检查；截图不提交。

## 四、每次必做的验证

1. 改动的每个 JS 文件都过 `node --check`。
2. `node tools/test-matcher.js` 全过。
3. `index.html` 与 `www/index.html` 的 `<div>` 开闭数量之差都等于 1（历史遗留的未闭合容器，新增的必须配对）。
4. 起本地静态服务，跑 `node tools/cdp.js tools/scenes/smoke.js` 全过且没有页面异常；再为新功能写一个 `tools/scenes/<名字>.js` 并跑过；截图亲眼检查；最后停掉服务。
5. 涉及模型接口的功能只用 mock 验证，不碰真实接口。

## 五、运行步骤

1. 读本文件，看第七节「进行中」和第六节「待办清单」。
2. 做冲突检查（见下）。需要跳过时，什么都不改，在输出里说明原因。
3. 从待办清单由上往下选第一个未完成的功能。做不了的标 `[!]` 并写明原因，换下一个。清单做完了可以自己在末尾补充新的（必须合规且能离线完成）。
4. 在第七节写下「进行中：<功能名>；开始于 <本地时间>；计划改动：<文件>」。
5. 实现 → 第四节的验证 → 同步 `www/` → 在 `CHANGELOG.md` 的 `## [未发布]` 下加一条 → 用户可见的功能在 `README.md` 补一句说明。
6. 更新本文件：待办打勾（拆片完成的写明剩余部分）、第七节恢复为「（无）」、第八节加一行。
7. `git add` 本次改动的具体文件（含本文件），`git commit`。
8. 输出不超过 10 行的总结：做了什么、改了哪些文件、提交哈希、怎么验证的、已知限制。

### 冲突检查

- `git status --porcelain` 有输出（工作区不干净）时：
  - 第七节有「进行中」条目 → 是上次没做完的，接管它并完成（这就算本次的新功能）；
  - 没有 → 视为用户自己的改动，不要提交、不要改动这些文件；能避开就做不冲突的功能，避不开就本次跳过并说明。
- 当前分支不是 `auto/features`：工作区干净就切过去，并记下原来的分支，结束时切回去；工作区不干净就本次跳过并说明。
- 第七节「进行中」的开始时间距现在不到 35 分钟 → 上一次运行可能还没结束，本次直接退出，不动任何文件。
- 环境异常（`node` 跑不起来、仓库损坏、验证工具失效）时不要硬提交，说明原因。

## 六、待办清单

由上往下做。`[ ]` 待做，`[x]` 完成，`[~]` 做了一部分（注明剩余），`[!]` 跳过（注明原因）。

- [ ] **1. 例句点词查义** — 全应用的英文例句（背诵卡片、单词弹窗、选择题等）里的词都能点，复用 `litLemma()` + `showWordDetail()`。
- [ ] **2. 诗词填空练习** — 用已导入作品的译文出挖空题：隐藏圈中的六级词，用户拼写填回并判对错，错的进错词本。入口放在诗词页阅读页。
- [ ] **3. 词族关联**（`docs/ROADMAP.md` 里 P1 待开发）— 单词弹窗里展示同族词，只从词库里找（如 abundant / abundance / abundantly），可点击。
- [ ] **4. 词汇量测评** — 从词库分层抽样出四选一题，估算掌握词汇量并给出报告，历史结果可对比。
- [ ] **5. 考试倒计时** — 设置考试日期，背诵页顶部显示倒计时，并提示按每日目标能否在考前过完一遍。
- [ ] **6. 学习报告（周报 / 月报）**（`docs/ROADMAP.md` 待开发）— 本周 / 本月学习量、新掌握数、错词数，可生成分享卡片（复用 `generateStatCard()` 的 canvas 代码）。
- [ ] **7. 深色模式** — 设置里增加深色开关，所有页面在深色下可读。注意现有样式里有大量硬编码颜色。
- [ ] **8. 生词卡片导出图片** — 把一篇作品的待学词汇生成可保存的图片卡片。
- [ ] **9. 最近查看的单词** — 记录在弹窗里查过的词，词典页提供「最近查看」筛选。
- [ ] **10. 打印生词表** — 待学 / 错词生成打印友好的页面（打印样式表 + 打印按钮）。
- [ ] **11. 诗词作品导入 / 导出** — 把书架上的作品（含译文）导出成 JSON 文件，也能再导入，用于换设备迁移。
- [ ] **12. 自定义主题色** — 设置里提供主色选择，按钮、进度条、圈选跟随变色。
- [ ] **13. 今日一词** — 打开应用时在背诵页顶部展示一个按日期轮换的词，未掌握的优先。
- [ ] **14. 词根词缀拆解** — 自编一张常见前缀 / 后缀 / 词根小表（约 80 条），在单词弹窗里显示拆解结果。
- [ ] **15. 默写模式入口** — `#spell` 页面已存在但无法进入，在练习页加「默写」模式按钮接入它。
- [ ] **16. 诗词页听音默写** — 播放某句英文朗读，用户写出句中的六级词。

## 七、进行中

（无）

## 八、已完成记录

| 时间 | 功能 | 提交 | 验证 | 已知限制 / 备注 |
|---|---|---|---|---|
| 2026-12-19 | 诗词页：导入中文诗文、自动英译、圈选六级词汇（基线，由人工会话完成） | `7283b46` | 单测 140 项、翻译流程 40 项、边界 17 项、界面截图 | 真实大模型接口未实测；安卓 / EXE 未重新打包；「朗读全文」受 500 字符上限限制 |
