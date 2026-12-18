# ARCHITECTURE — NovelCritic

> 本文记录当前已实现的架构，不把路线图写成功能。
> 状态标记：`CONFIRMED`、`IMPLEMENTED`、`TESTED`、`PROPOSED`、`IN_PROGRESS`、`DEFERRED`、`REJECTED`、`UNKNOWN`。
> 核对基准：`v0.1.2`（2026-12-19 公开同步；当前提交以 `git log` 为准）；本次检查：2026-12-19。

## 1. 当前技术形态

- [IMPLEMENTED] NovelCritic 是一个标准 **Agent Skill**：`SKILL.md` 提供核心工作流，`references/` 按需加载详细规则，`rubric.json` 提供机器可读的评分配置。没有运行时服务、数据库服务、网络 API 或第三方 npm 依赖。来源：`README.md`「Core features」「Requirements and compatibility」；`package.json`。
- [CONFIRMED] 它**不是 DSH 插件**，当前也不依赖 DSH 专属工具；DSH 只是已验证的宿主之一。来源：`README.md`「Requirements and compatibility」；`SKILL.md`。
- [IMPLEMENTED] 本仓库新增的 `.dsh/memory/` 是开发记忆，不属于 Skill 的评审运行时；其中 `RECALL_ENGINE.md` 是研究摘要，不是运行时模块，也不进入安装副本。来源：本目录、`AGENTS.md`、`scripts/install-skill.mjs`。

## 2. 主要组件

| 组件 | 状态 | 当前职责 | 来源 |
|---|---|---|---|
| `SKILL.md` | IMPLEMENTED | 核心边界、九步评审工作流、固定评分表、优先级/置信度、必需报告形状、专项模式路由 | `SKILL.md` |
| `references/scoring-rubric.md` | IMPLEMENTED | 六维定义、分数锚点、等级区间、不得扣分条件、跨维度规则 | `references/scoring-rubric.md` |
| `references/evaluation-procedure.md` | IMPLEMENTED | 扩大版核查清单、证据账本、评分步骤、交付前自检 | `references/evaluation-procedure.md` |
| `references/output-template.md` | IMPLEMENTED | Standard/Deep 九段报告模板、引文/读者假设/片段规则、可选混合审阅 3.7/3.9 子节、历史记录格式 | `references/output-template.md` |
| `references/modes.md` | IMPLEMENTED | 五种原有专项模式加可选 Hybrid review 的输出与边界 | `references/modes.md` |
| `references/calibration.md` | IMPLEMENTED | 追加式历史、参考章节、复评与稳定性测试说明 | `references/calibration.md` |
| `references/continuity-check.md` | IMPLEMENTED | 连续性检查的来源层级与冲突协议 | `references/continuity-check.md` |
| `rubric.json` | IMPLEMENTED | 机器可读的维度、最大值、等级区间、校准目标；`scoring_method: six-dimension-100-v1` | `rubric.json` |
| `scripts/score.mjs` | IMPLEMENTED | 校验六个整数分数并计算总分/等级 | `scripts/score.mjs` |
| `scripts/history.mjs` | IMPLEMENTED | 追加式历史记录、复评关联、参考标记；要求完整六维分数和总分 | `scripts/history.mjs`、`references/calibration.md` |
| `scripts/calibration.mjs` | IMPLEMENTED | 重复一致性、质量阶梯、版本对比的本地分析；不调用模型 | `scripts/calibration.mjs` |
| `scripts/validate-skill.mjs` | IMPLEMENTED | 包结构、frontmatter、版本、表格/算术一致性校验 | `scripts/validate-skill.mjs` |
| `scripts/install-skill.mjs` | IMPLEMENTED | 把 Skill 复制到 Skills 目录，不包含 `.git`、`.github`、`tests/results` 等 | `scripts/install-skill.mjs` |
| `tests/*.md`、`tests/unit.test.mjs` | IMPLEMENTED | 四类 Live 协议、回归协议（含混合审阅手动 Live 检查）、27 项机械测试 | `tests/`、`package.json` |
| `tests/fixtures/` | IMPLEMENTED | 合成对照片段；不是真实投稿 | `tests/fixtures/README.md` |
| `evals/evals.json` | IMPLEMENTED | Agent Skills 风格评测场景 | `evals/evals.json` |
| `README.md` / `CHANGELOG.md` / `REFERENCE_RESEARCH.md` | IMPLEMENTED | 使用说明、版本历史、来源与设计研究 | 仓库根目录 |
| `AGENTS.md`、`.dsh/memory/` | IMPLEMENTED | 仅本项目开发使用的自动指令入口与长期记忆（不随 Skill 安装） | `AGENTS.md`；本目录 |
| `.dsh/memory/RECALL_ENGINE.md` | IMPLEMENTED | NovelCritic 相关 Recall Engine 的研究摘要、Pre-001/Pre-002 结果、限制与下一阶段优先级；不是运行时自动记忆 | `RECALL_ENGINE.md` |

## 3. 评分体系

- [IMPLEMENTED] `scoring_method` 为 `six-dimension-100-v1`；v0.1.1 未改变此标识、权重、锚点或等级区间。来源：`package.json`、`rubric.json`、`CHANGELOG.md` [0.1.1]。
- [CONFIRMED] v0.1.2 只把版本字段更新为 `0.1.2`；`scoring_method`、六维、权重、锚点、等级和总分公式均未改变。来源：提交 diff、`rubric.json`、`CHANGELOG.md` [0.1.2]。
- [IMPLEMENTED] 六维及满分：

| 维度 | key | 满分 |
|---|---|---:|
| 情节与结构 | `plot_structure` | 20 |
| 人物塑造 | `character` | 20 |
| 叙事与节奏 | `narrative_rhythm` | 15 |
| 语言与表达 | `language` | 20 |
| 世界观与一致性 | `world_consistency` | 15 |
| 阅读体验 | `reading_experience` | 10 |

- [IMPLEMENTED] 总分必须是六项实际整数分数的算术和；不允许重新加权、曲线或印象分。来源：`SKILL.md`「5. Compute and check the score」；`rubric.json`。
- [IMPLEMENTED] 等级：总分 95–100 极优秀、90–94 优秀、85–89 良好、80–84 较好、75–79 合格偏上、70–74 基本合格、60–69 存在明显不足、0–59 存在严重问题；单维按占满分的 90/80/70/60% 分档。完整规则见 `references/scoring-rubric.md`。
- [IMPLEMENTED] 校准目标（`rubric.json`）：重复一致性总分极差 ≤3、单维极差 ≤2；质量阶梯最小分差 ≥8；防止三档都落在 80–90 中间带。来源：`rubric.json`。
- [IMPLEMENTED] 任一维度材料不足时不出总分；已声明的未完片段不出总分，只有现有材料独立支持的维度可得暂定分，不得因后续事件/关系/规则尚未出现而扣分。来源：`SKILL.md`「4. Analyse the six dimensions」「Required report shape」；`references/output-template.md`；`CHANGELOG.md` [0.1.1]。

## 4. 评审流程

[IMPLEMENTED] `SKILL.md` 的默认工作流为九步：

1. 确认范围与材料完整性（标题、范围、前文/设定/大纲/受众是否提供）。
2. 在不评分的情况下通读，确定章节任务、人物、冲突与后续关系。
3. 收集证据：短而精确的引文、已提供设定中的规则事实、或完整材料中的不存在。
4. 分析六维；每维按评分锚点定档并给整数分。
5. 计算并核对总分与等级。
6. 单独评估整卷贡献，不把章节重要性计入单章分数。
7. 最多列三个主要成功点与三个主要问题，按影响排序，使用 P0–P3。
8. 给出五种建议之一（Ready for final / Light edit / Partial rewrite / Structural redesign / Undetermined）和独立置信度。
9. 仅在用户明确要求保存或已有历史文件时保存历史；默认输出报告而不保存。

v0.1.1 补充的评审口径（均已写入规范）：

- [CONFIRMED] 后续卷章节默认面向已读前文的追更读者，但不假定读者记得所有细节；未提供前文、设定集或历史章节是范围与置信度限制，不是扣分理由；读者记忆负担须有具体的当前文本证据；当前文本自身的指代不清、因果断裂或内部矛盾仍可评价。来源：`SKILL.md`「1. Fix the scope」；`references/scoring-rubric.md`「Cross-cutting rules」；`CHANGELOG.md` [0.1.1]。
- [CONFIRMED] 引号内文字必须是所提供原文中连续、逐字一致的子串；转述必须去掉引号；交付前核对代词、虚词、数字和标点。来源：`references/output-template.md`「Rules that apply to every report」；`references/evaluation-procedure.md`「9. Self-check before delivery」。
- [CONFIRMED] 局部错字、漏字、常见搭配问题若不妨碍理解或造成误读，通常归 P2；P1 保留给密集到形成实质阅读障碍或关键信息歧义的机械问题。优先级与维度分数是不同判断。来源：`SKILL.md`「7. Rank findings and set priorities」；`CHANGELOG.md` [0.1.1]。
- [CONFIRMED] 对无明确标准写法的生造词或疑似错词，只指出具体搭配问题并请作者确认原词，不并列语义方向明显不同的替换候选。来源：`references/output-template.md`「Rules that apply to every report」；`CHANGELOG.md` [0.1.1]。

## 5. 报告结构与评审模式

- [IMPLEMENTED] 两份报告形式共用同样的九段顺序：基本信息、综合评分、六维详细评价、最成功的地方（最多三项）、最值得注意的问题（最多三项）、整卷贡献、修改优先级、最终结论、评审置信度。来源：`SKILL.md`「Required report shape」；`references/output-template.md`。
- [IMPLEMENTED] 仅当作者明确要求 Hybrid review 时，在第 3 节内增加 `编辑视角评价`、`读者视角评价` 与 `视角一致或分歧说明`（标准 3.7 / 深度 3.9），不新增一级章节、第二套分数或第二个评审代理；两个视角可一致或分歧，分歧保留并解释，不平均、不强行制造，不因此改分。来源：`references/modes.md` F；`references/output-template.md`；`SKILL.md`。
- [IMPLEMENTED] Standard 默认、紧凑；Deep 不改变分数与九段结构，增加证据、场景/结构、人物行为、连续性和修改建议的分析。来源：`README.md`「Report modes」。
- [IMPLEMENTED] 五种原有专项模式加 v0.1.2 可选混合审阅：

| 当前名称 | 读法/别名 | 评分 | 主要产出 |
|---|---|---|---|
| Reader-only | 读者模式 / Pure Reader | 不打分 | 兴趣、困惑、拖沓、情绪反应、继续阅读意愿 |
| Strict editor | 严格编辑 | 按严格编辑要求审查；不做完整评分报告 | 逻辑、人物、叙事、语言、一致性问题，不制造缺陷 |
| Volume structure | 整卷结构 / Whole Volume | 不用单章分数代替整卷判断 | 多章结构、人物成长、重复、节奏、伏笔与回收、章节必要性 |
| Continuity check | 连续性检查 | 不打分 | 事实、知识、时间线、物件、能力、世界规则对照 |
| Version comparison | 版本对比 / Blind Version Compare | 两版各评分，但不自动 pass/fail | 实际改动、改善、退步/权衡、风格变化、偏好；可盲评 |
| Hybrid review | 混合审阅 | 仍按默认六维打一次分，不新增分数 | 第 3 节内编辑视角与读者视角、一致/分歧说明；单评审者、单一读者假设、一个评分集 |

来源：`references/modes.md`；`README.md`「Specialized modes」。v0.1.1 未新增模式；v0.1.2 新增可选混合审阅，原有五种规则保持不变。来源：`CHANGELOG.md` [0.1.1]、[0.1.2]。

## 6. 历史与校准接口

- [IMPLEMENTED] 评审历史是作者工作区的可选 JSON 文件，约定路径 `novelcritic-reviews/evaluation_history.json`；追加记录，不覆盖旧记录，不保存稿件正文。复评通过 `previous_review_id` 关联并产生新记录。混合审阅沿用同一 schema（`report_mode: standard|deep`、`review_mode: hybrid`），不产生新 `scoring_method` 或双记录。来源：`README.md`「Review history and calibration」；`references/calibration.md`；`CHANGELOG.md` [0.1.2]。
- [IMPLEMENTED] `scripts/calibration.mjs` 对文件路径与结果对象统一走 `loadReviewResult` 校验；`scripts/history.mjs` 拒绝非字符串 `notes` 及无效 CLI 参数；`score.mjs`/`calibration.mjs` 拒绝未知选项。以上为 v0.1.2 Bug 修复。来源：工作树 `scripts/`、`tests/unit.test.mjs`。
- [IMPLEMENTED] `scripts/install-skill.mjs` 的安装过滤排除仅用于仓库开发的 `AGENTS.md`（以及 `.git`、`.dsh`、`node_modules`、`.github`、`tests/results` 除 README 外的内容）；帮助和 README 同步，单元测试在临时目录实际执行安装并验证输出自包含。工作区根 `.dsh/skills/novelcritic` 已更新为 v0.1.2 的 44 个文件。来源：`scripts/install-skill.mjs`、`tests/unit.test.mjs`、本轮安装校验。
- [IMPLEMENTED] `scripts/history.mjs` 的正式记录要求完整六维分数和总分；v0.1.1 明确：任一层无分数/无总分的片段报告不得写入正式历史，不得为满足 schema 编造分数；历史 JSON 仅在用户要求保存或历史文件已配置时输出/保存。来源：`SKILL.md`「9. Persist only when appropriate」；`references/output-template.md`「History record JSON」；`CHANGELOG.md` [0.1.1]。
- [IMPLEMENTED] 参考章节是作者风格/质量预期的校准锚点，不是模版，也不能推翻本次文本或设定。来源：`SKILL.md`「Calibration and continuity」；`references/calibration.md`。
- [IMPLEMENTED] `tests/results/` 保存 v0.1.0 正式基准报告、输入、原始输出、JSON 和 meta；更早的基线归档保留在 `tests/results/archive/`（被 `.gitignore` 排除，本地保留）。来源：`tests/results/README.md`；`tests/results/FINAL-TEST-REPORT.md`。

## 7. 模块关系与数据流

```text
用户提交的章节/节选 + 可选前文、设定、大纲、目标
        │
        ▼
评审模型加载 SKILL.md
        ├─ 按需读 references/scoring-rubric.md、evaluation-procedure.md、
        │  output-template.md、modes.md、continuity-check.md、calibration.md
        ├─ 读取 rubric.json 的机器可读配置
        ▼
九步评审流程 → 六维分数 + 证据 → 总分/等级
        ├─ Standard 或 Deep 九段报告（默认不保存）
        └─ 仅当用户要求保存或历史已配置 → 可选历史记录 JSON

可选本地脚本：
  scripts/score.mjs        校验分数并求和/定级
  scripts/history.mjs      追加式历史与参考标记
  scripts/calibration.mjs  重复一致性/质量阶梯/版本对比分析
  scripts/validate-skill.mjs  结构、版本、表格、算术校验
  scripts/install-skill.mjs   安装 Skill 副本
```

- [IMPLEMENTED] Skill 本身不调用网络或外部模型服务；评审由宿主中的模型读取这些指令后完成。脚本只做本地校验/分析，不调用模型。来源：`README.md`「Requirements and compatibility」「Testing」；`CHANGELOG.md`。
- [IMPLEMENTED] 开发记忆 `.dsh/memory/` 只被人/代理作为项目文档读取，不在上述评审数据流内。来源：本目录；`README.md`「Known limitations」明确 NovelCritic 不虚构记忆系统。2026-12-19 的 Recall Engine 研究摘要同样不改变这条数据流。

## 8. 已实现与尚未实现

| 状态 | 内容 |
|---|---|
| IMPLEMENTED | 标准 Agent Skill 核心、六维评分、Standard/Deep 报告、五种原有专项模式加可选混合审阅、证据与材料边界规则、空/未读完文本 fail-closed 规则、可选追加式历史/校准/评分/安装脚本、27 项单元测试、四类 Live 协议文档与混合审阅手动 Live 检查、合成夹具、示例、参考研究、GitHub Actions 配置（Node 20/22/24） |
| PROPOSED / UNKNOWN | Narrative Flow Analysis、Writing Practice、Style Study、Context Management、Local-first NC App、桌面端/移动端、产品级文档检索/记忆；Recall Engine 的自动读取/更新、结构化运行时记忆、原文检索与事实核验均未见实现，见 `ROADMAP.md`、`RECALL_ENGINE.md` |
| REJECTED / 非目标 | 自动改写或代写小说、默认修改稿件、为追求完整而编造分数、把缺前文当作自动缺陷、把计划写成已实现 |
| NOT IMPLEMENTED | 自动引文校验脚本（v0.1.1 仅要求人工/模型交付前逐字核对）；v0.1.1 的新 Live 基准 |

## 9. 主要来源

`SKILL.md`、`rubric.json`、`references/`、`scripts/`、`tests/`、`README.md`、`CHANGELOG.md`（当前 v0.1.2；历史基线 `9a57b47`）；`tests/results/FINAL-TEST-REPORT.md`；`RECALL_ENGINE.md`（Pre-001/Pre-002 聚合摘要）。

## 记录日志

- 2026-12-18 — 初建；依据 v0.1.1 提交内容与仓库当前文件。
- 2026-12-18 — 更新 v0.1.2 工作树：可选 Hybrid review 3.7/3.9 子节、评分/history 不变、脚本边界修复、26 项机械测试。
- 2026-12-18 — 第二阶段：安装过滤排除 `AGENTS.md` 并加自包含测试（27 项）；工作区安装副本 0.1.2 已核验；6 项隔离上下文 Live 回归记录在 ignored staging。
- 2026-12-19 — v0.1.2 公开发布同步；记录 Recall Engine 研究摘要与自动记忆规划；明确它们是文档/研究记忆，不在评审数据流或安装包中。
