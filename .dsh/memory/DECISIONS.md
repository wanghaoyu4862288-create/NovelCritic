# DECISIONS — NovelCritic

> 本文记录产品与工程决策。**已确认决策、被取代/否决项、尚未确认的提案分开记录**。
> 状态标记：`CONFIRMED`、`IMPLEMENTED`、`TESTED`、`PROPOSED`、`IN_PROGRESS`、`DEFERRED`、`REJECTED`、`UNKNOWN`。
> 核对基准：`v0.1.2`（2026-12-19 公开同步；当前提交以 `git log` 为准）；本次检查：2026-12-19。
> 没有来源依据的理由不补写；无法确认的标为 `UNKNOWN`。

## 1. 已确认的产品与工程决策

### D-001 · 固定六维、百分制、算术总分

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.0 初始版本；v0.1.1 保持不变
- **决策：** 使用固定的六维量表（20/20/15/20/15/10），总分 100，必须等于六项实际整数分数之和；不重新加权、不按总体印象调分。
- **原因：** 让评分可审计、可比较，减少分数漂移和印象式总分。
- **来源：** `README.md`「Core features」「Scoring model」；`SKILL.md`「5. Compute and check the score」；`rubric.json`；`CHANGELOG.md` [0.1.1]。

### D-002 · 证据驱动的评审

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.0；v0.1.1 进一步强化引文纪律
- **决策：** 重要评价需要原文短引文、已提供 canon 的事实或对完整材料的精确描述；没有证据就不能编造扣分或优点。
- **原因：** 核心承诺是 traceable、repeatable review；作者需要能回查依据，而不是得到一个不能审计的分数。
- **来源：** `SKILL.md`「3. Collect evidence」「Non-negotiables」；`README.md` 开头与「Core features」。

### D-003 · 只评审，不自动改写小说

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.0
- **决策：** NovelCritic 默认只读评审；不重写整章、不修改稿件文件、不改变人物/情节/世界观；用户明确要求后才可提供简短、可选且明确标注的建议，不能冒充已应用的修改。
- **原因：** 保持评审者与作者的边界，避免把“修改后的文本”伪装成评审证据；产品不是 ghostwriter 或 line editor。
- **来源：** `README.md`「What it is」；`SKILL.md`「Operating boundaries」「Non-negotiables」。

### D-004 · 单章质量与整卷贡献分开

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.0
- **决策：** 六维分只评提交章节自身的表现；不因章节在卷中重要而加分，也不因它是铺垫而自动扣分；整卷贡献单独判断。
- **原因：** setup 可以既必要又质量一般；好章节也可能结构冗余，两个判断不能混成一个印象分。
- **来源：** `SKILL.md`「6. Separate single-chapter quality from volume contribution」；`README.md`「Core features」。

### D-005 · 客观缺陷、审美选择与证据不足分开

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.0
- **决策：** 个人偏好不是缺陷；不把安静场景、反常规结构、未解释的悬念、朴素文字或困难人物自动当成缺陷；证据不足时明确说明，而不是猜一个结论。
- **原因：** 评审应区分文本问题、读者反应、编辑判断与评审者偏好，并避免为了显得严格而制造缺陷。
- **来源：** `SKILL.md`「Operating boundaries」「7. Rank findings and set priorities」；`references/scoring-rubric.md`「Cross-cutting rules」。

### D-006 · 材料不足与未完成片段不输出总分

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.0 确立“任一维度无分则不出总分”；v0.1.1 明确未完片段的处理
- **决策：** 只有六个维度都得到有效评分时才给总分；已声明未完的章节/片段不输出总章总分，只对现有材料可独立判断的维度给暂定分，其余标“材料不足，暂不评分”；不得因后续事件、关系或规则尚未出现而扣分，也不得为填满六格编造分数。
- **原因：** 宁可局部评审，也不要虚假精确；片段缺失是材料边界，不是文本缺陷。
- **来源：** `SKILL.md`「4. Analyse the six dimensions」「Required report shape」；`references/output-template.md` 通用规则；`CHANGELOG.md` [0.1.1]。

### D-007 · 前文缺失不自动扣分；后续卷默认按追更读者理解

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.1
- **决策：** 对连载作品的后续卷章节，除非用户要求新读者入口或独立阅读评估，默认读者看过前文；但不假定完整记忆、不要求重复旧设定。未提供的前文、canon 或设定资料只是核验与置信度限制，不是扣分理由；当前文本自身可证的指代不清、因果断裂或内部矛盾仍可评价。
- **原因：** 质量审计发现旧报告把缺少前文造成的阅读门槛计入多个维度；这违反了“不得因未提供材料扣分”的既有原则，也会重复扣分。
- **来源：** `CHANGELOG.md` [0.1.1]；`SKILL.md`「1. Fix the scope」；`references/scoring-rubric.md`「Context and reader memory」。

### D-008 · 引文必须逐字、可验证；转述不得伪装成引文

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.1
- **决策：** 引号内文字必须是所提供原文中连续、逐字一致的子串；代词、虚词、数字、标点不得自行替换；无法确认就回原文核对，或去掉引号改成明确转述。
- **原因：** 证据链依赖准确引文；审计发现实际评审报告中出现“你们学院院长”“五千字论文”等非原文引述。
- **来源：** `CHANGELOG.md` [0.1.1]；`references/output-template.md`「Rules that apply to every report」；`references/evaluation-procedure.md`「9. Self-check before delivery」。

### D-009 · 机械性语言错误的 P1/P2 口径与疑似错词处理

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.1
- **决策：** 不妨碍理解、不造成误读的局部错字、漏字和常见搭配错误通常归 P2；只有密集到造成实质阅读障碍或关键信息歧义的机械问题才考虑 P1。优先级与语言分数不是同一判断。对语义不明确的疑似错词，只标“疑似搭配问题，请作者确认原词”，不并列语义方向明显不同的替换词。
- **原因：** 同类语言错误在不同报告间出现 P1/P2 漂移；部分校订建议超出可证范围，可能把作者的口语/戏谑声口当成错词。
- **来源：** `CHANGELOG.md` [0.1.1]；`SKILL.md`「7. Rank findings and set priorities」；`references/output-template.md`「Rules that apply to every report」。

### D-010 · 评审历史追加式保存，默认不写、不完整不写

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.0 确立追加式历史；v0.1.1 统一“默认不输出历史 JSON”的规则
- **决策：** 历史记录仅在用户明确要求保存或历史文件已配置时输出/追加；旧记录不覆盖，复评产生新记录并通过 `previous_review_id` 关联；不保存稿件正文。任一层材料不足、没有总分的结果不得写入正式历史，也不得为了满足 schema 编造分数。
- **原因：** 保持评审可追溯并保护旧记录；同时避免 v0.1.0 的 `SKILL.md` 与 `output-template.md` 关于“是否附 JSON”的规则冲突，以及不完整评分被伪装成完整记录。
- **来源：** `README.md`「Review history and calibration」；`SKILL.md`「9. Persist only when appropriate」；`references/output-template.md`「History record JSON」；`CHANGELOG.md` [0.1.1]。

### D-011 · 保留历史测试基准，不追溯重写

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.0–v0.1.1
- **决策：** 旧测试结果、失败样本和归档不删除、不覆盖旧分数；新的测试或版本另起记录。v0.1.1 明确不重新运行或改写 v0.1.0 基准；v0.1.1 的规则补丁并不把自己的结果冒充为旧基准。
- **原因：** 校准和审计需要保留真实运行结果，包括不理想的分数；如果为了好看而修改历史，就失去校准证据。
- **来源：** `tests/results/README.md`（“Never overwrite an earlier result…”）；`SKILL.md`「9. Persist only when appropriate」「Calibration and continuity」；`CHANGELOG.md` [0.1.1]「Not claimed」；`tests/results/FINAL-TEST-REPORT.md`。

### D-012 · 当前产品形态是标准 Agent Skill，不是 DSH 插件

- **状态：** [CONFIRMED] / [IMPLEMENTED]
- **版本：** v0.1.0
- **决策：** 用 `SKILL.md` + `references/` 的可移植 Agent Skill 交付，不绑定 DSH 私有插件运行时；DSH 是已验证宿主之一。可选脚本只用 Node 内置模块。
- **原因：** README 强调 portable、plain Markdown、无网络/厂商 API 依赖，便于在其他兼容 Agent Skills 的客户端复用（其他客户端尚未逐一验证）。
- **来源：** `README.md`「Core features」「Requirements and compatibility」；`SKILL.md` 与 `package.json`。

### D-013 · 以仓库内 Markdown 建立开发长期记忆（v0.1 记忆系统）

- **状态：** [CONFIRMED] / [IMPLEMENTED]（2026-12-18 建立；2026-12-19 纳入 v0.1.2 公开同步并扩展范围）
- **决策：** 开发长期记忆放在本仓库 `.dsh/memory/` 的 Markdown 中，由项目根 `AGENTS.md` 作为 DSH 项目级入口；不安装记忆插件、不改 DSH Profile、不做自动蒸馏。原始资料是事实来源，记忆只是索引/摘要。
- **原因：** 需要在换会话后保留项目背景，同时避免全局记忆/插件跨项目影响和其他隐私风险。
- **来源：** 2026-12-18 用户任务说明；`AGENTS.md`；本目录各文件。
- **2026-12-19 修订：** 按用户当日归档指令，本记忆目录扩展为同时保存 NovelCritic 相关 Recall Engine 的研究摘要、实验结论与优先级；仍不写小说正文、原始实验材料、个人数据或无关项目。自动加载/自动蒸馏仍未实现。详见 `RECALL_ENGINE.md`。

### D-014 · 混合审阅：单评审者、单评分、可选的双视角报告子节

- **状态：** [CONFIRMED] / [IMPLEMENTED] / [TESTED]（机械契约 + 6 项单次隔离上下文 Live 回归，含 Hybrid Standard/Deep 与默认路径隔离；不是正式基准；见 `TESTS.md`）
- **版本：** v0.1.2（2026-12-18 开发，2026-12-19 发布同步）
- **决策：** 新增可选的 **Hybrid review / 混合审阅**，仅在作者明确要求时使用。它是一个评审者、一份标准或深度九段报告、一组六维分和一个总分；只在第 3 节内部增加 `编辑视角评价`、`读者视角评价`、`视角一致或分歧说明`（标准 3.7 / 深度 3.9）。编辑视角做创作诊断；读者视角针对普通读者阅读当时的理解难度、信息混淆、记忆负担、衔接、疑惑与情绪体验。两视角可一致或分歧，分歧必须保留并解释，不强行制造、不平均、不因此改分。读者视角按文本在阅读位置已给出的信息重建，不假装不知道已提供的后续材料；不伪造受众数据，不新增代理或第二套评分。原有默认报告与五种专项模式规则不变。
- **原因：** 用户要求补齐编辑/读者视角区分，但 v0.1.1 实际没有混合模式，只有默认评分与独立 reader-only / strict-editor 等模式。把旧模式简单改标签会伪造能力；以独立可选模式补充真实规范，同时保持评分、九段结构和历史 schema 兼容，是范围最小的做法。
- **来源：** `references/modes.md` F；`references/output-template.md`；`SKILL.md`；`CHANGELOG.md` [0.1.2]；`tests/unit.test.mjs`；`tests/regression-test.md`。

### D-015 · Recall Engine：结构化记忆必须与原文按需检索和独立事实核验配合

- **状态：** [TESTED]（Pre-002 单次研究实验）/ [PROPOSED]（产品实现尚未开始）
- **版本：** 研究快照 2026-12-19；不改变 NovelCritic v0.1.2 评分、模式或运行时。
- **决策：** 不把结构化摘要当作完整前文的等价替代。Recall Engine 若进入产品，应采用“结构化记忆 + 原文片段按需检索 + 独立事实核验”：记忆保存实体/关系、事件时间线、知识/物品状态、伏笔与来源标签；需要逐字引文、精确台词、动作收尾、场景细节或高把握归属时回到原文。
- **原因：** Pre-002 中 C 组（仅结构化记忆）在人物/事件/设定主干上与 B 组接近，目标章审阅 Token 明显更少，30 题无完全事实错误；但 30 题有 6 题只能部分正确（精确台词、离开动作、书房光影、画面细节等遗漏），1 处引文由记忆概括改写，未覆盖 B 发现的 2 个细粒度前后文张力。B 组完整前文 30/30；A 组无前文虽总分同 B，前文衔接核对为 0/8。
- **来源：** 本地私有实验报告 `_recall-pre002/final-report.md`、`memory-test-scores.json`、`token-summary.json`（不提交）；`RECALL_ENGINE.md`；`PROGRESS.md`。

### D-016 · 下一阶段正式纳入自动项目记忆（用户指定优先级）

- **状态：** [CONFIRMED] 用户 2026-12-19 指定为下一阶段优先事项；[PROPOSED] 设计与实现均未开始。
- **决策：** 先在 NovelCritic / Recall Engine 设计“新对话启动时自动读取项目记忆”，随后设计阶段性工作完成、重要决策形成、上下文接近上限时的记忆更新；同时覆盖结构化记忆、历史追踪、冲突处理、更新核验和交接，目标是减少长期人工维护负担。自动读取/更新、插件或自动蒸馏目前不存在，不得写成已实现。
- **原因：** 现有 `.dsh/memory/` 依赖仓库内会话加载 `AGENTS.md`，工作区根会话仍需手工打开；Pre-002 证明记忆有助降低成本但会丢失精确细节，需要可验证、可追溯、可交接的机制。
- **来源：** 2026-12-19 用户归档指令；`RECALL_ENGINE.md` §4；`ROADMAP.md`；`AGENTS.md`。

## 2. 被取代、否决或不再采用的方案

- **R-001 · 自动改写/代写小说** —— [REJECTED]（v0.1.0）。理由与边界见 `SKILL.md`「Operating boundaries」；产品不做 ghostwriter。
- **R-002 · 未要求保存时也把历史 JSON 作为默认输出** —— [REJECTED / SUPERSEDED]（v0.1.1 取代 v0.1.0 旧口径）。旧规则见历史版本 `SKILL.md`，v0.1.1 已统一为 `output-template.md` 的“仅在要求/已配置时”；来源：`CHANGELOG.md` [0.1.1]。
- **R-003 · 把未提供前文/设定集造成的缺口计作扣分** —— [REJECTED]（v0.1.1）。旧评审做法被质量审计指出；规范已改为范围与置信度限制；来源：`CHANGELOG.md` [0.1.1]、`references/scoring-rubric.md`。
- **R-004 · 对已声明未完的片段给出完整章节总分或按未发生剧情扣分** —— [REJECTED]（v0.1.1）。来源：`CHANGELOG.md` [0.1.1]；`references/output-template.md`。
- **R-005 · 用不改原文的引号转述冒充逐字引文** —— [REJECTED]（v0.1.1）。来源：`CHANGELOG.md` [0.1.1]；`references/output-template.md`。
- [UNKNOWN] 仓库和 Git 历史中没有找到其他正式记录的废弃产品方案；不凭空补齐。

## 3. 尚未确认的讨论方案

- **P-001 · 长期产品方向：Local-first NC App** —— [PROPOSED / 未确认]
  - 用户在本任务提供的背景称长期产品方向是 Local-first NovelCritic App；可能的形式：桌面端优先，后续再考虑移动端，本地存储小说、项目资料、评审记录和写作档案，用户主动调用 API 时才发送所需文本。
  - **核实结果：** 当前仓库没有 App 代码、设计文档或正式 ADR；Git 历史也未记录这个决定。它不能算已确认的工程决策，更不能算已实现功能。
  - **理由：** 仓库中没有正式写下的成本/隐私/市场论证；不补写理由。来源：本轮用户任务背景（非仓库文件）。
- **P-002 · 中期能力：Narrative Flow Analysis、Writing Practice、Style Study、Context Management** —— [PROPOSED]
  - 用户背景提出这些方向；当前仓库未找到对应代码、设计文档或已批准计划，全部仍是规划。Context Management 尚未实现；来源：本轮用户任务背景（非仓库文件）。
- **P-003 · “暂不急于开发 App 或上架 DSH Market”** —— [UNKNOWN]
  - 本任务要求记录该讨论，但仓库文件、CHANGELOG 和 Git 历史中均未找到正式决策、日期或论证；不能将其写成已确认决定。若用户确认，应补充日期、原因和来源后迁入已确认区。
- **P-004 · 真实小说章节试评 v0.1.1** —— [REJECTED / SUPERSEDED]（2026-12-18/19 已在 v0.1.2 上完成 Pre-001/Pre-002 私有研究实验；不再按“先在 v0.1.1 试评”的旧建议执行。结果与限制见 `RECALL_ENGINE.md`；不是公开正式基准）。

## 4. 来源与核验

- 已实现事实：`SKILL.md`、`references/`、`rubric.json`、`README.md`、`CHANGELOG.md`、`package.json`、`scripts/`、`tests/` @ `9a57b47`。
- Git：`git log` 显示初始版本 `7cfba5e`、v0.1.1 `9a57b47`。
- 基准：`tests/results/FINAL-TEST-REPORT.md`、`tests/results/meta/manifest.json`。
- 未在仓库出现的未来方向：本轮用户任务提供的背景，仅作为 `PROPOSED` / `UNKNOWN`，不冒称已确认。

## 记录日志

- 2026-12-18 — 初建；区分已确认决策/被取代项/未确认提案。
- 2026-12-18 — 新增 D-014：可选混合审阅不改变评分/旧模式，保持九段与单一评分集；保留“不得把旧 reader-only 改标签冒充混合模式”的边界。
- 2026-12-18 — 第二阶段实证：D-014 的 Hybrid Standard/Deep 通过单次隔离上下文回归；默认标准报告未出现混合审阅内容；安装脚本的 `AGENTS.md` 排除属 D-014 工作树的小修复，不改变模式/评分决策。
- 2026-12-19 — 新增 D-015（Pre-002 证据驱动：记忆+按需原文检索+独立事实核验）与 D-016（用户指定自动项目记忆优先级，尚未实现）；D-013 发布同步并扩展至 Recall Engine 研究摘要；P-004 旧试评建议标注被 Pre-001/Pre-002 取代。
