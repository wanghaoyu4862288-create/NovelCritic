# PROGRESS — NovelCritic

> 状态标记：`CONFIRMED`、`IMPLEMENTED`、`TESTED`、`PROPOSED`、`IN_PROGRESS`、`DEFERRED`、`REJECTED`、`UNKNOWN`。
> 核对基准：`v0.1.2`（2026-12-19 公开同步；提交哈希以 `git log` 为准）；本次检查：2026-12-19。
> 仓库代码和测试结果是实际状态的权威；本页是进度索引。

## 1. 当前状态

- [CONFIRMED] 当前公开发布版本：**v0.1.2**（2026-12-19 发布同步；提交哈希以 `git log` 为准）；分支 `main` 跟踪 `origin/main`。此前 HEAD 为 `9a57b47 Release NovelCritic v0.1.1`。来源：`package.json`、`rubric.json`、`SKILL.md`、`git log`、`git status`。
- [CONFIRMED] 2026-12-18 建立记忆前，仓库工作区干净；业务代码和现有跟踪文档当时没有未提交改动（2026-12-18 的状态，后续 v0.1.2 发布见下）。来源：当时 `git status`。
- [IMPLEMENTED] 2026-12-18 的初始记忆任务只新建本记忆目录，以及配套的 `AGENTS.md` 和 `.gitignore` 例外；v0.1.2 的产品代码改动另见下一节。来源：当时工作区状态。
- [CONFIRMED] 当前没有已实现的插件式记忆系统、NC App、自动蒸馏、全局记忆、自动更新触发器或自动读取机制。本仓库的 `.dsh/memory/` 只是开发记忆文件；Recall Engine 的自动记忆是下一阶段工作（见 `RECALL_ENGINE.md`）。来源：2026-12-19 仓库检查。

## 2. 已完成

- [IMPLEMENTED] **v0.1.0 初始版本**（提交 `7cfba5e`）：六维评分、SKILL 工作流、证据规则、Standard/Deep 报告、五种专项模式、参考研究、示例、合成夹具、Node 脚本和机械测试。来源：`CHANGELOG.md` [0.1.0]；`git log`。
- [TESTED] **v0.1.0 四类 Live 基准完成**（2026-12-16）：A 一致性 84/86/84；B 质量阶梯 82/73/66；C 两个标签对调盲评均偏好 v2；D 无背景盲评 84（medium confidence）。范围与限制见 `tests/results/FINAL-TEST-REPORT.md`。
- [IMPLEMENTED] **v0.1.1 规范补丁**（提交 `9a57b47`，2026-12-17）：补充前文缺失/追更读者规则、未完片段评分、逐字引文自检、机械性错误的 P1/P2 口径、疑似错词保守表述，统一历史 JSON 规则；无新权重、新锚点、新模式或新依赖。来源：`CHANGELOG.md` [0.1.1]。
- [TESTED] **v0.1.1 机械检查**：`npm run check` 通过结构校验（40 个必需文件、0 错误、0 警告）和 19 项单元测试。来源：`CHANGELOG.md` [0.1.1]「Verified」；2026-12-18 本次重新运行同样通过（未被要求保存结果文件）。
- [IMPLEMENTED] **开发记忆系统 v0.1**（2026-12-18）：建立 `.dsh/memory/` 下的 PROJECT、ARCHITECTURE、DECISIONS、PROGRESS、TESTS、ROADMAP、MAINTENANCE，以及根目录 `AGENTS.md` 启动入口；不安装插件、不改 DSH Profile。2026-12-18 当时尚未提交；2026-12-19 已随本次公开同步提交。
- [IMPLEMENTED] **v0.1.2 工作树变更**（2026-12-18）：修复校准结果对象校验、历史 `notes` 类型、CLI 未知参数/位置参数控制；安装脚本排除仓库开发用 `AGENTS.md` 并增加安装输出行为测试；新增可选 Hybrid review 契约与报告子节（3.7 标准 / 3.9 深度），保持九段结构、六维评分和旧模式不变；补充空/未读完输入的 fail-closed 规范、evals、手动 Live 回归说明和版本元数据。来源：`CHANGELOG.md` [0.1.2] 与工作树 diff。
- [TESTED] **v0.1.2 机械检查**：`npm run check` 通过；结构校验 40 个必需文件、0 错误、0 警告，27 项单元测试全部通过（0 失败）。安装副本已更新到工作区根 `.dsh/skills/novelcritic`：44 个文件与仓库逐字节一致、版本 `0.1.2`、无 `AGENTS.md`/`.dsh`/benchmark。6 项隔离上下文 Live 回归（Hybrid Standard/Deep、reader-only、strict-editor、continuity 及默认标准路径）全部按模式形态完成，原始输出在 ignored `tests/results/.staging/v0.1.2-live/`；详见 `TESTS.md`。
- [IMPLEMENTED] **v0.1.2 公共同步**（2026-12-19）：已检查工作树差异、确认无私有语料进入暂存区，修正 `.gitignore` 后与项目记忆一起进入公开提交；不加改写历史、不使用 force push。提交后的准确哈希见 `git log`。
- [TESTED] **Recall Engine Pre-001**（2026-12-18）：单会话长上下文、33 章前文；无压缩；上下文 421,698 → 585,626 Token；18 道回忆题 1 个重大材料错误、2 个轻微不精确。不是干净零起点基线。
- [TESTED] **Recall Engine Pre-002**（2026-12-18/19）：A/B/C 三组独立上下文，NovelCritic v0.1.2 Hybrid Review · Deep；三组审阅 82/82/84；30 道冻结题得分 A 2/60（28 题明确不确定、0 事实错误）、B 60/60、C 54/60（24 正确、6 部分、0 错误）。C 构建+审阅 5,861,630 Token，比 B 7,121,679 少 17.69%；C 目标审阅比 B 少 68.33%；记忆构建成本约在第一次后续目标章审阅摊平。详见 `RECALL_ENGINE.md`。
- [IMPLEMENTED] **项目记忆扩到 Recall Engine 研究线**（2026-12-19）：新增 `RECALL_ENGINE.md` 并更新 AGENTS/PROJECT/DECISIONS/PROGRESS/TESTS/ROADMAP/MAINTENANCE；只记录聚合结果，不提交原始小说、结构化记忆文件、逐题答案或私有报告。

## 3. 正在进行

- [CONFIRMED] v0.1.2 发布、项目记忆归档和公开同步已在 2026-12-19 本次归档中完成；结果由 Git 提交与远端核验记录确认。
- [CONFIRMED] 用户 2026-12-19 指定的下一阶段优先级尚未实施：正式纳入自动项目记忆、新对话自动读取、阶段完成/重要决策/接近上限时更新、结构化记忆/历史/冲突处理/更新核验/交接，以及减少长期人工维护。状态为 `[PROPOSED]`，不是已实现功能。详见 `ROADMAP.md`、`DECISIONS.md` D-016。
- [UNKNOWN] 仓库内没有记录用户当前是否还在私下进行其他 NovelCritic 工作；不要把未知工作写进仓库进度。

## 4. 未完成事项（规划/验证）

- [PROPOSED] 在真实小说章节上试评 **v0.1.1**，观察评审质量和评分稳定性，再决定下一版本修改。来源：用户本轮任务背景（短期方向）；仓库没有对应计划文件。
- [PROPOSED] 在独立持久化的 DSH Session 中复跑基准；扩展到更长章节、更多模型和低质文本校准。来源：`CHANGELOG.md`「Unreleased」；`tests/results/FINAL-TEST-REPORT.md`「Recommended next steps」。
- [PROPOSED] 处理 `quality-strong.md` 残留的封条物态、五剂对五十六人缺口、指代含混、周烈到场巧合等夹具问题；视决定修改夹具并重跑受影响测试。来源：`CHANGELOG.md`「Unreleased」；`tests/results/FINAL-TEST-REPORT.md` §3.2、§9。
- [PROPOSED] 对 `quality-weak.md` 做受控重复测试，确认低端绝对分数波动是否复现。来源：`tests/results/FINAL-TEST-REPORT.md` §6、§9。
- [PROPOSED] 增加更多语言、类型、节选长度和不同节奏的夹具；为 Live 协议增加可选运行适配器；验证 DSH 之外的 Agent Skills 客户端；扩展参考章节工作流。来源：`README.md`「Roadmap」；`CHANGELOG.md`「Unreleased」。
- [PROPOSED] 评估自动引文核对工具；当前 v0.1.1 只有规范与自检要求，无自动校验脚本。来源：`references/evaluation-procedure.md`；`CHANGELOG.md` [0.1.1]。
- [PROPOSED] 以真实章节对 v0.1.1 做 Live 验证；目前 v0.1.1 没有新 Live 基准，v0.1.0 报告不能代表补丁后的实测。来源：`README.md`「Status」「Testing」；`CHANGELOG.md` [0.1.1]。
- [PROPOSED] 为混合审阅（Hybrid review）做独立持久化上下文中的重复性 Live 校准，检查两种视角在更多文本上的区分度、读者知识边界与分歧保留；当前已完成标准/深度各一次隔离上下文回归（原始输出在 ignored staging），尚无重复性/持久化 Session 校准。来源：`tests/regression-test.md`、`CHANGELOG.md` [0.1.2]「Not claimed」。
- [PROPOSED] **Recall Engine 后续实验**：同一份结构化记忆复用多个目标章节、原文片段按需检索、独立事实核验、跨模型验证与重复性/成本测量。当前 Pre-002 只有单目标章、单次、单模型证据。
- [PROPOSED] **自动项目记忆下一阶段**：新会话启动自动加载、阶段性完成/重要决策/高上下文占用触发更新、冲突与更新核验、交接协议、低负担维护；当前均为规划，不是产品功能。 
- [UNKNOWN] 是否以及何时开发 Local-first App、Narrative Flow Analysis、Writing Practice、Style Study、Context Management、是否上架 DSH Market：无仓库内正式计划或日期；见 `ROADMAP.md`、`DECISIONS.md`。

## 5. 当前阻塞问题

- [CONFIRMED] 当前没有已记录的、阻止核心评审功能运行的 P0/P1 阻塞；v0.1.0 最终基准报告记录“无 P0、无确认的严重 P1”，但保留若干 P2 限制。来源：`tests/results/FINAL-TEST-REPORT.md` §1、§8。
- [CONFIRMED] **验证覆盖不足不是已实现功能的保证**：尚无 v0.1.1 新 Live 基准；未验证多模型、长章节、严格持久化独立 Session、其他客户端、所有专项模式。来源：`README.md`「Known limitations」；`tests/results/FINAL-TEST-REPORT.md` §9。
- [UNKNOWN] 真实用户试用中的新问题尚无系统记录；后续出现时应按 `MAINTENANCE.md` 更新 TESTS、DECISIONS 和 PROGRESS，不应凭记忆覆盖此条目。

## 6. 暂缓/未启动的方向

- [PROPOSED] 中长期产品方向（Local-first NC App、桌面优先后移动、Narrative Flow Analysis、Writing Practice、Style Study、Context Management）尚未实现，仓库中也没有正式立项；见 `ROADMAP.md`。
- [UNKNOWN] “暂不急于开发 App 或上架 DSH Market”未在仓库中找到正式确认记录，不能当作已确认的延期决定；见 `DECISIONS.md` P-003。
- [REJECTED] 自动改写小说、自动编造分数、把计划写成已实现，均不符合本项目的既有约束。来源：`SKILL.md`；本任务规则。

## 7. 来源与最近核对

- `CHANGELOG.md` @ `9a57b47`
- `git log --format='%h | %ad | %s' --date=iso-strict -5`
- `tests/results/FINAL-TEST-REPORT.md`
- `tests/results/meta/manifest.json`
- `npm run check`（2026-12-18 与 2026-12-19：结构校验 PASS，27 个单元测试通过；未写 tracked 结果文件）；`tests/results/.staging/v0.1.2-live/{SUMMARY.md,audit.json,meta.json,outputs}`；工作区 `.dsh/skills/novelcritic` 安装校验输出。
- `RECALL_ENGINE.md`（2026-12-19）；本地私有 `_recall-pre002/final-report.md` 与 `manifest.json`、`token-summary.json`、`memory-test-scores.json`、`session-audit.json`（不提交到公开仓库）。
- `README.md` @ `9a57b47`

## 记录日志

- 2026-12-18 — 初建；记录 v0.1.1 已完成状态、未完成验证项与记忆系统初始化。
- 2026-12-18 — 记录 v0.1.2 工作树：脚本 Bug 修复、可选混合审阅、fail-closed 输入规则、26 项机械测试与隔离上下文冒烟；未提交。
- 2026-12-18 — 第二阶段：更新工作区安装副本为 0.1.2（44 文件一致）；修复安装脚本复制 `AGENTS.md` 的问题并加测试（27 项通过）；完成 5 项必需 Live 回归 + 默认路径隔离检查，原始输出留 ignored staging；仍未提交、未推送。
- 2026-12-19 — 归档 Pre-001/Pre-002；新增 Recall Engine 记忆页；更新优先级；v0.1.2 与项目记忆进入公开提交并同步 Git 远端（提交哈希以 Git 日志/最终报告为准）；自动记忆尚未实现。
