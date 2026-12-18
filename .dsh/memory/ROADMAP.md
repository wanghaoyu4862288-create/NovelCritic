# ROADMAP — NovelCritic

> 这里全部是规划/提案，不是已实现功能，也不是交付承诺。没有来源的项目明确标记。
> 状态标记：`CONFIRMED`、`IMPLEMENTED`、`TESTED`、`PROPOSED`、`IN_PROGRESS`、`DEFERRED`、`REJECTED`、`UNKNOWN`。
> 核对基准：`v0.1.2`（2026-12-19 公开同步；当前提交以 `git log` 为准）；本次检查：2026-12-19。

## 0. 当前优先级（用户 2026-12-19 指定；实现尚未开始）

- [CONFIRMED]（用户优先级）[PROPOSED]（实现）：将项目自动记忆功能正式纳入 NovelCritic / Recall Engine。
- [PROPOSED] 设计新对话启动时自动读取项目记忆的机制；当前只有仓库内 `AGENTS.md` 的手工/项目入口，工作区根会话不会自动加载。
- [PROPOSED] 设计阶段性工作完成、重要决策形成、上下文接近上限时的记忆更新机制；需要明确触发条件、写入范围、去重和人工确认。
- [PROPOSED] 设计结构化记忆、历史追踪、冲突处理、更新核验与交接机制；不能只追加摘要而丢失来源、旧决策或验证状态。
- [PROPOSED] 减少长期人工维护项目记忆的负担；自动生成候选更新、可审阅差异、低风险写入与高风险待确认相结合。
- [PROPOSED] 下一轮实验：同一份记忆复用多个目标章节、原文按需检索、独立事实核验、跨模型验证、重复性和成本测量。Pre-002（2026-12-18/19）只覆盖单目标章、单次、单模型。
- [CONFIRMED] 建议新对话从“新会话自动加载项目记忆的最小闭环”开始，再设计触发式更新与冲突/核验协议；在此之前不得把这些能力写成已实现。详见 `RECALL_ENGINE.md` §4。

## 1. 已写入仓库的计划（均未完成）

来源：`README.md`「Roadmap」；`CHANGELOG.md`「Unreleased」；`tests/results/FINAL-TEST-REPORT.md`「Recommended next steps」。

- [PROPOSED] 在独立持久化的 DSH 会话中复跑基线，扩展到更长章节、更多模型版本和低质量文本校准。
- [PROPOSED] 增加更多语言、类型、不同节选长度和不同节奏/歧义的夹具。
- [PROPOSED] 为 Live 协议提供可选的兼容 Agent 环境运行适配器；当前脚本只分析结果，不调用模型。
- [PROPOSED] 在 DSH 之外的 Agent Skills 客户端验证发现、加载与报告行为。
- [PROPOSED] 扩展参考章节工作流，但不把参考章节变成模仿模板。
- [PROPOSED] 处理 `quality-strong.md` 残留歧义、对 `quality-weak.md` 做受控重复测试，并视结果重跑受影响测试。
- [PROPOSED] 考虑为未来 `scoring_method` 变化提供有文档的迁移格式。

## 2. 短期（用户提供方向，仓库无正式计划文件）

- [REJECTED / SUPERSEDED] 早期“先用 v0.1.1 在真实小说章节试评”的建议：2026-12-18/19 已在 v0.1.2 上完成 Pre-001/Pre-002 私有研究实验，不再按旧建议执行；它们是本地研究实验，不是正式公开基准。见 `RECALL_ENGINE.md`。
- [PROPOSED] 用私有研究语料扩展 Pre-002：同一份记忆复用多个目标章节、原文片段按需检索、独立事实核验、跨模型/多评审者验证；先定义验收标准再跑。此前没有正式基准。
- [PROPOSED] 根据真实问题决定下一版修改；目前没有已确认的下一版本号、日期或验收阈值。
- [PROPOSED] 对 v0.1.2 混合审阅做独立持久化上下文的**重复性** Live 校准：在更多文本上验证标准/深度报告中的两种视角区分度、读者阅读位置知识边界、分歧保留与评分不变；当前单次隔离上下文回归已完成（raw 在 ignored staging），仍缺重复性/跨模型证据。来源：`tests/regression-test.md`；`CHANGELOG.md` [0.1.2]「Not claimed」；本轮 `tests/results/.staging/v0.1.2-live/`。
- [UNKNOWN] 是否有指定的真实文本范围、对照模型或样本量；仓库未记录。

来源：本轮用户任务背景。不要把“准备试评”写成“已试评完成”。

## 3. 中期（用户提供方向，均未实现）

- [PROPOSED] **Narrative Flow Analysis** — 仅命名和列入方向；当前仓库无代码、规范或验收定义。
- [PROPOSED] **Writing Practice** — 同上；当前 Skill 是评审产品，不是练习/写作工具。
- [PROPOSED] **Style Study** — 同上；当前仓库无对应模式或脚本。
- [PROPOSED] **Context Management / Recall Engine** — 用户背景指出这是未来规划中的重要功能，尚未实现；当前产品不维护小说世界状态数据库，也不自动检索/记忆稿件上下文。2026-12-19 起有 Pre-001/Pre-002 私有研究摘要与下一阶段方向（`RECALL_ENGINE.md`），但仍是研究记录，不是产品功能。

来源：本轮用户任务背景；当前仓库检查（未找到这些功能的实现或设计文件）。

## 4. 长期（用户提供方向，未立项/未实现）

- [PROPOSED] **Local-first NC App** 是用户背景中的长期产品方向：桌面端优先，后续再考虑移动端。
- [PROPOSED] 方向特征（来自用户背景）：本地存储小说、项目资料、评审记录和写作档案；只有用户主动调用 API 时才发送所需文本。
- [UNKNOWN] 正式立项、产品负责人、时间表、技术选型、数据模型、同步/加密方案和商业/发布方式均未记录。
- [UNKNOWN] 是否/何时上架 DSH Market、何时开始 App 开发：仓库未找到正式决策；不能把“暂且不急于”当作已确认的延期记录。

来源：本轮用户任务背景；仓库内无实现或正式 ADR。这里记录的是方向和待确认项，不是承诺。

## 5. 明确不承诺/已拒绝的方向

- [REJECTED] 自动改写小说、替代作者写作、把未实现的规划当作已发布功能：不属于当前路线。来源：`SKILL.md`；本任务规则。
- [CONFIRMED] 当前发布不包含 App、自动记忆插件、自动蒸馏、自动读取/更新触发器、Narrative Flow Analysis、Writing Practice、Style Study 或 Context Management 运行时；Recall Engine 只有研究记忆与下一步提案。来源：当前仓库文件结构与 `README.md`、`CHANGELOG.md`、`RECALL_ENGINE.md`。

## 6. 来源与更新规则

- 仓库规划来源：`README.md`「Roadmap」；`CHANGELOG.md`「Unreleased」；`tests/results/FINAL-TEST-REPORT.md`「Recommended next steps」。
- 用户提供的中长期方向仅来自本轮任务；若没有新证据，保持 `PROPOSED`；若用户正式确认，应在 `DECISIONS.md` 记录日期/理由/来源后再更新这里。
- 规划变化时更新本文件，并保留被替换/延期/取消的条目和原因；不要只把新计划写进记忆而抹去旧内容。

## 记录日志

- 2026-12-18 — 初建；区分仓库已列计划与用户提供的未确认方向。
- 2026-12-18 — 将混合审阅的正式 Live 校准列为 PROPOSED；未把机械测试或隔离上下文冒烟写成正式基准。
- 2026-12-18 — 第二阶段完成单次混合审阅 Live 回归后，保留“重复性/持久化上下文校准”为 PROPOSED；未把单次输出列为正式基准。
- 2026-12-19 — 新增当前优先级：自动项目记忆、新会话自动读取、触发式更新、冲突/核验/交接；登记 Pre-002 后续实验方向。旧“先用 v0.1.1 试评”标注被 Pre-001/Pre-002 取代；未把提案写成已实现。
