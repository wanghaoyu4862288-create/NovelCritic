# PROJECT — NovelCritic

> 本文是 NovelCritic 的开发记忆，不是 NovelCritic 产品运行时的 AI 记忆功能。
> 状态标记：`CONFIRMED`、`IMPLEMENTED`、`TESTED`、`PROPOSED`、`IN_PROGRESS`、`DEFERRED`、`REJECTED`、`UNKNOWN`。
> 核对基准：`v0.1.2`（2026-12-18 开发，2026-12-19 公开同步；当前提交以 `git log` 为准）；本次检查：2026-12-19。
> 来源路径均相对仓库根目录。源代码、测试和 Git 历史优先于本摘要。

## 1. 项目目标

- [CONFIRMED] NovelCritic 是 **Evidence-Based AI Novel Reviewer**：一个用于网络小说、轻小说和长篇小说的可移植评审 Skill，帮助作者了解提交章节在固定、公开标准下的表现。来源：`README.md`「What it is」；`SKILL.md` 开头。
- [CONFIRMED] 每次评审给出固定的六维百分制评分、可追溯的原文依据、独立的整卷贡献判断、P0–P3 修改优先级、发布建议和与材料充分度挂钩的置信度。来源：`README.md`「What it is」。
- [CONFIRMED] 它不是小说生成器、自动改写器、文字编辑、大纲生成器或职业编辑的替代品；默认只读评审，不修改稿件文件，也不输出替换章节。来源：`README.md`「What it is」；`SKILL.md`「Operating boundaries」。
- [CONFIRMED] 分数是有证据的结构化判断，不是对文学价值的客观测量。来源：`README.md` 开头说明与「Known limitations」。

## 2. 产品定位

- [IMPLEMENTED] 形态是标准 **Agent Skill**，不是 DSH 插件：`SKILL.md` 配合按需加载的 `references/`，资源用相对路径引用，不依赖特定模型、网络服务或厂商 API。来源：`README.md`「Core features」「Requirements and compatibility」；`SKILL.md`。
- [IMPLEMENTED] 评审以用户提交的章节/节选为主对象；缺少前文、设定集、大纲时须记录材料边界，不能假装读过未提供的材料。来源：`SKILL.md`「1. Fix the scope」。
- [IMPLEMENTED] 具备 Standard（默认）和 Deep 两种报告形式；Standard 紧凑，Deep 在不改变九段结构和评分的前提下展开证据、场景/结构分析、连续性与修改方向。来源：`README.md`「Report modes」；`references/output-template.md`。
- [IMPLEMENTED] 提供六种专项评审模式：Reader-only、Strict editor、Hybrid review（v0.1.2 新增的可选混合审阅）、Volume structure、Continuity check、Version comparison（需要时盲评）；已有五种模式规则不变。来源：`README.md`「Specialized modes」；`references/modes.md`。
- [IMPLEMENTED] 可选的本地 Node 脚本提供评分计算、追加式评审历史、校准分析、结构校验和 Skill 安装；评审本身不依赖这些脚本。来源：`README.md`「Requirements and compatibility」；`package.json`。
- [IMPLEMENTED] 项目当前做的是“评审 Skill”，不是 App、网站或自动记忆系统。来源：当前目录结构与 `package.json`；`README.md`。
- [CONFIRMED] 自 2026-12-19 起，本仓库记忆同时归档伴随研究线 **Recall Engine** 的设计、实验结论与优先级；它没有改变 NovelCritic 的评审运行时，也没有进入 Skill 安装包。研究摘要见 `RECALL_ENGINE.md`。

## 3. 核心设计原则

- [IMPLEMENTED] **固定六维与算术总分**：总分必须等于六项整数实际得分之和，不重新加权、不做印象分。来源：`SKILL.md`「5. Compute and check the score」；`rubric.json`。
- [IMPLEMENTED] **证据驱动**：重要评价必须来自原文短引文、已提供设定/规则或对完整材料的精确描述；没有证据就让位给问题或不确定性。来源：`SKILL.md`「3. Collect evidence」；`references/scoring-rubric.md`。
- [IMPLEMENTED] **评审与写作边界**：默认只评审，不自动改写；作者明确要求后才可给简短、明确标注的可选建议，且不得冒充已应用的修改。来源：`SKILL.md`「Operating boundaries」。
- [IMPLEMENTED] **区分缺陷、审美选择和证据不足**：不因个人偏好扣分，不把安静场景、反常规结构或未解释悬念自动判成缺陷。来源：`SKILL.md`「Operating boundaries」「7. Rank findings」；`references/scoring-rubric.md`。
- [IMPLEMENTED] **单章质量与整卷贡献分离**：章节是否重要不能直接改变章节质量分；整卷判断单独输出。来源：`SKILL.md`「6. Separate single-chapter quality from volume contribution」。
- [IMPLEMENTED] **材料不足不造总分**：任一维度无法评分时不输出 100 分总分；v0.1.1 进一步规定已声明的未完片段不出总分，只有材料独立支持的维度可得暂定分数，且不得因后续内容尚未出现而扣分。来源：`SKILL.md`「4. Analyse the six dimensions」「Required report shape」；`CHANGELOG.md` [0.1.1]。
- [IMPLEMENTED] **历史可追溯**：可选的评审历史是追加式的，旧分数不被覆盖；复评以新记录和 `previous_review_id` 关联；历史不保存稿件正文。来源：`README.md`「Review history and calibration」；`references/calibration.md`。

## 4. 当前版本与成熟度

- [CONFIRMED] 当前公开发布版本为 **v0.1.2**（2026-12-19 同步提交；提交哈希以 `git log` 为准）：`package.json`、`rubric.json`、`SKILL.md` 的版本字段均为 `0.1.2`；此前 HEAD 为 `9a57b47 Release NovelCritic v0.1.1`（2026-12-17）。来源：本次同步前 `git log`、测试输出与 2026-12-19 发布记录。
- [TESTED] 当前工作区实际安装副本已更新为 **v0.1.2**：位于 `.dsh/skills/novelcritic`（工作区根，不是仓库内 `.dsh`），44 个文件与仓库逐字节一致，不含 `AGENTS.md`、`.dsh` 或 benchmark；结构校验 40 文件 / 0 错误 / 0 警告。来源：2026-12-18 第二阶段安装与校验。
- [CONFIRMED] 仓库公开地址：<https://github.com/wanghaoyu4862288-create/NovelCritic>；当前本地分支 `main` 跟踪 `origin/main`。来源：`git remote -v`、`git status`。
- [CONFIRMED] 版本演进：`v0.1.0` 为初始功能版本（提交 `7cfba5e`）；`v0.1.1` 是发布口径、证据纪律和规范一致性的补丁版本，未新增评审模式、依赖或评分权重变化；`v0.1.2`（2026-12-18 开发，2026-12-19 发布）为 Bug 修复与混合审阅指南补丁，未改变六维权重、锚点、等级、总分公式或 `scoring_method`。来源：`git log`；`CHANGELOG.md` [0.1.0]、[0.1.1]、[0.1.2]。
- [CONFIRMED] 成熟度应表述为**早期公开版本/公开测试基线**，而不是已稳定的通用评分标准：评分为模型相关的有证据判断；成功案例不能保证所有模型、所有文本都稳定。来源：`README.md`「Status」「Known limitations」；`tests/results/FINAL-TEST-REPORT.md`。
- [TESTED] 最后一次正式 Live 基准是 **v0.1.0**（2026-12-16），详见 `tests/results/FINAL-TEST-REPORT.md`；v0.1.1 和 v0.1.2 都没有重新运行正式 Live 基准，不能把 v0.1.0 的基准结果说成后续版本的实测结果。v0.1.2 已完成机械回归和 6 项单次隔离上下文 Live 回归（5 项必需 + 默认路径防污染），原始输出在 ignored staging，详见 `TESTS.md`；仍不是正式基准。来源：`CHANGELOG.md` [0.1.1]、[0.1.2]「Not claimed」。
- [TESTED] **Recall Engine Pre-001/Pre-002** 已在 2026-12-18/19 完成（Pre-002 为 A/B/C 三组对照、30 道冻结记忆题、C 组独立结构化记忆和用量审计）。它们不是 NovelCritic 的正式产品基准；只作用于私有本地语料，原始材料与逐题答案不在本仓库。摘要见 `RECALL_ENGINE.md` 与 `TESTS.md`。

## 5. 技术形态与目录概览

```text
NovelCritic/
├── SKILL.md                  # 核心评审约定与流程
├── rubric.json               # 机器可读六维配置
├── references/               # 评分、流程、报告模板、模式、连续性、校准
├── scripts/                  # 评分/历史/校准/校验/安装脚本（Node 内置模块）
├── tests/                    # 四类 Live 协议、单元测试、合成夹具、结果记录
├── evals/                    # Agent Skills 风格评测场景
├── examples/                 # 示例报告与示例校准（非实测数据）
├── README.md                 # 使用文档
├── CHANGELOG.md              # 版本与变更记录
├── REFERENCE_RESEARCH.md     # 设计研究、来源与许可说明
├── LICENSE                   # MIT
├── AGENTS.md                 # DSH 项目级启动指令（指向本记忆目录）
└── .dsh/memory/              # 开发长期记忆（含 RECALL_ENGINE.md；不是产品运行时功能）
```

- [IMPLEMENTED] 历史评审记录约定存放在作者工作区的 `novelcritic-reviews/evaluation_history.json`，不放进 Skill 安装目录，也不保存稿件正文。来源：`README.md`「Review history and calibration」；`references/calibration.md`。
- [IMPLEMENTED] `.dsh/memory/` 是本仓库的开发记忆，供维护者/开发者查阅；NovelCritic Skill 的评审运行时不读取它，也不把它用于评估小说。来源：本轮任务要求与本目录文件。
- [CONFIRMED] Recall Engine 的自动读取/更新、结构化运行时记忆和检索/核验模块尚未实现；`RECALL_ENGINE.md` 只是研究与实验摘要，原始私有材料留在工作区外的 `_recall-pre001/`、`_recall-pre002/`。

## 6. 运行与验证环境

- [CONFIRMED] 评审本身只需要提交文本和用户提供的上下文；不需要网络、服务器、MCP 工具或包安装。可选脚本要求 Node.js 20+，只用 Node 内置模块。来源：`README.md`「Requirements and compatibility」；`package.json`。
- [TESTED] v0.1.0 最后基准运行环境为：DSH `0.3.0-rc.2`、Windows、Node.js `v24.21.0`、reviewer model `deepseek-official/deepseek-flash`（DeepSeek-V4.1-Flash），使用 9 个隔离子代理评审上下文，而非 9 个独立持久化 DSH Session。来源：`tests/results/FINAL-TEST-REPORT.md`；`tests/results/meta/manifest.json`。
- [CONFIRMED] 项目文档目前仍写“verified in DeepSeek Harness 0.3.0-rc.2”（`README.md`）。2026-12-18 本机运行时检查显示实际 DSH 为 `0.3.0-rc.3`，DSH 内置 Electron Node 为 `v24.22.3`，shell Node 为 `v24.21.0`。这是环境观察，不等同于新增的官方兼容性验证；`[UNKNOWN]` v0.1.1 在 `0.3.0-rc.3` 上完成全量验证的记录尚不存在。
- [CONFIRMED] 当前 DSH 提供官方项目级指令加载机制：`@deepseek-ai/dsh-agent-instructions`（装在 `0.3.0-rc.3` 安装包内；standard/ptc 预设启用），读取从 Git 项目根到会话工作目录的 `AGENTS.md`/`CLAUDE.md`。本项目新增根级 `AGENTS.md` 作为记忆入口；不涉及插件或 Profile 修改。来源：DSH 0.3.0-rc.3 安装文档/预设文件检查（2026-12-18）。
- [CONFIRMED] 本次建立记忆的会话，其工作目录位于 NovelCritic 的父工作区而不是 NovelCritic Git 仓库本身；该会话不会自动加载仓库根 `AGENTS.md`。从 NovelCritic 仓库内作为工作目录启动的新会话才适用项目指令链；2026-12-19 归档会话仍在父工作区，因此新会话尚需打开仓库入口或手工读取 `.dsh/memory/`，自动加载机制是下一阶段任务。

## 7. 相关文件

- 当前架构：`ARCHITECTURE.md`
- Recall Engine 研究摘要：`RECALL_ENGINE.md`
- 决策与未确认方案：`DECISIONS.md`
- 进度与待办：`PROGRESS.md`
- 测试与已知缺陷：`TESTS.md`
- 短中长期规划：`ROADMAP.md`
- 记忆维护规则：`MAINTENANCE.md`

## 8. 主要来源

- `README.md` @ `9a57b47`
- `SKILL.md` @ `9a57b47`
- `CHANGELOG.md` @ `9a57b47`
- `package.json`、`rubric.json` @ `9a57b47`
- `tests/results/FINAL-TEST-REPORT.md`、`tests/results/meta/manifest.json`
- 本地私有实验报告/清单（不随仓库发布）：工作区 `_recall-pre001/`、`_recall-pre002/` 的 `final-report.md`、`manifest.json`、`token-summary.json`、`session-audit.json`、`memory-test-scores.json`
- `git log --format='%h | %ad | %s' --date=iso-strict -5`（本次检查）
- DSH 0.3.0-rc.3 安装包的 `@deepseek-ai/dsh-agent-instructions` README 与 Web 预设检查（2026-12-18）

## 记录日志

- 2026-12-18 — 初建；依据 `v0.1.1` 提交和本轮只读环境检查整理。
- 2026-12-18 — 记录 v0.1.2 工作树变更：可选混合审阅、输入边界与脚本 Bug 修复、26 项机械测试；未提交、无新正式 Live 基准。
- 2026-12-18 — 第二阶段：工作区 `.dsh` 安装副本更新为 v0.1.2（44 文件一致）；修复安装脚本误带 `AGENTS.md` 并加测试（27 项机械测试通过）；完成 6 项隔离上下文 Live 回归；未提交或推送。
- 2026-12-19 — 公开发布同步 v0.1.2（详见 Git 提交）；新增 `RECALL_ENGINE.md`，归档 Pre-001/Pre-002；记录自动记忆下一阶段优先级与实验局限；Memory 仍不改变 Skill 运行时。
