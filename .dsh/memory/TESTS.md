# TESTS — NovelCritic

> 本文区分：测试方法、已执行的测试、已知缺陷、尚未验证的假设。
> 状态标记：`CONFIRMED`、`IMPLEMENTED`、`TESTED`、`PROPOSED`、`IN_PROGRESS`、`DEFERRED`、`REJECTED`、`UNKNOWN`。
> 当前公开发布产品版本：v0.1.2（2026-12-19 同步；提交哈希以 `git log` 为准）；最后一次正式 Live 基准：v0.1.0。本次检查：2026-12-19。

## 1. 测试方法

- [IMPLEMENTED] **机械检查**：`npm run check` 运行 `scripts/validate-skill.mjs` 和 `node --test tests/unit.test.mjs`。当前验证 40 个必需文件、0 错误、0 警告、27 个单元测试。覆盖包结构、frontmatter、版本、评分表/算术一致性、等级区间、历史不可变性、校准分析、结果对象校验、CLI 错误/成功路径、原有模式与报告深度文档、混合审阅契约、空/未读完输入规范、安装输出自包含（不含 `AGENTS.md`/`.dsh`/benchmark）和版本元数据一致性。来源：`README.md`「Testing」；`CHANGELOG.md` [0.1.2]「Verified」。
- [IMPLEMENTED] **四类 Live 协议文档**：一致性、质量阶梯、版本对比、无背景盲评；另有回归协议文档（v0.1.2 增加混合审阅手动 Live 检查）。它们依赖独立评审上下文，不能被 `node:test` 替代；正式历史结果存放在 `tests/results/`。来源：`README.md`「Review history and calibration」；`tests/`。
- [IMPLEMENTED] **合成夹具**：强/中/弱质量文本、两个修订版本、盲评短章、连续性 canon/章节；全部为合成测试素材，不包含真实投稿。来源：`tests/fixtures/README.md`。
- [IMPLEMENTED] **本地分析脚本**：`scripts/calibration.mjs` 对 JSON 结果做重复一致性、质量阶梯、版本对比统计；脚本不调用模型。`examples/sample-calibration.md` 的数字是为格式演示虚构的，不是证据。来源：`README.md`「Testing」；`examples/sample-calibration.md`。
- [IMPLEMENTED] CI 配置在 Node 20/22/24 运行 `npm run check`（`.github/workflows/ci.yml`；本次环境检查未运行 CI）。

## 2. 已完成的正式测试：v0.1.0 基准

### 测试条件

- [TESTED] 日期：2026-12-16；宿主：DSH `0.3.0-rc.2`、Windows、Node `v24.21.0`；reviewer model：`deepseek-official/deepseek-flash`（DeepSeek-V4.1-Flash），未覆盖模型。
- [TESTED] 九个新鲜隔离子代理评审上下文：A 三次、B 三次、C 两次、D 一次；上下文之间不共享报告、标签或分数。
- [CONFIRMED] 独立性限制：这些是隔离评审上下文，不是新建的独立持久化用户可见 DSH Session；严格 Session 级独立性未验证。
- 来源：`tests/results/FINAL-TEST-REPORT.md` §1–§2；`tests/results/meta/manifest.json`。

### 结果

| 测试 | 结果 | 目标判断 |
|---|---|---|
| A · 同一文本一致性（`quality-strong.md` v2） | 84 / 86 / 84；极差 2；单维最大极差 1；confidence 均 medium | 总分极差 ≤3、单维极差 ≤2：**通过**；优点一致，主要问题大量重叠 |
| B · 质量阶梯（strong / mixed / weak） | 82 / 73 / 66；分差 16；confidence 均 medium | 排序成立、强度≥8、未全部聚集 80–90：**通过** |
| C · 盲评版本对比 | pass 1：v2 88 vs v1 74；pass 2（标签对调）：v2 87 vs v1 76；两轮均偏好 v2 | 无自动 pass/fail；定性目标满足 |
| D · 无背景盲评 | 84；confidence medium | 未编造世界设定、未把悬念当漏洞、说明材料不足；但有一处时间线事实转述错误，**未完全通过** |

- [TESTED] 所有数字和算术在 `tests/results/FINAL-TEST-REPORT.md` §4–§5 有记录；原始报告、输入、JSON 和 calibration 输出在 `tests/results/`。没有维度权重、总和或算术错误证据。
- [CONFIRMED] 结论：最终报告记录**无 P0、无确认的严重 P1**，建议作为 initial/public-test baseline；若干 P2 和覆盖限制保留。来源：`tests/results/FINAL-TEST-REPORT.md` §1、§8。

### 基准暴露的已知缺陷/限制

- [CONFIRMED] `quality-strong.md` v2 仍有封条干湿物态、5 剂对 56 人缺口、关键台词指代含混、周烈到场偏巧等残留问题；`quality-mixed.md` 仍有“瘦高个儿”首次无体貌交代的问题。来源：`tests/results/FINAL-TEST-REPORT.md` §3.2、§8.3。
- [CONFIRMED] D 报告把“日期却在三年前——她爹咽气的那天之后”转述成“死后三年”，是事实性复述错误。来源：`tests/results/FINAL-TEST-REPORT.md` §4（Test D）、§8.3。
- [CONFIRMED] 对照轮次（非受控）观察：`quality-weak.md` 上一轮修复前基线 49 分，v0.1.0 最终基准 66 分；未做受控重复，属于低端绝对分数稳定性风险（报告中暂列 P2，若控制复现应升级）。来源：`tests/results/FINAL-TEST-REPORT.md` §6、§8.2。
- [CONFIRMED] 本轮基准只测一个模型、短合成文本，B 每档/D 各一次；未测试 reader-only、strict-editor、volume-structure、continuity、历史持久化或参考章节校准的 Live 行为。来源：`tests/results/FINAL-TEST-REPORT.md` §9。

## 3. v0.1.1 / v0.1.2 的修改与当前机械验证

- [IMPLEMENTED] v0.1.1（2026-12-17）是规范补丁：补充上下文/追更读者规则、未完成片段评分、引文逐字要求、机械错误的 P1/P2 校准、疑似错词不推测、历史 JSON 仅在要求/配置时输出；评分权重、锚点、等级、总分公式和 `scoring_method` 不变。来源：`CHANGELOG.md` [0.1.1]。
- [TESTED] **当前机械检查（2026-12-18）**：`npm run check` 通过；结构校验 40 个必需文件、0 错误、0 警告；19 个单元测试全部通过（本环境重新运行；未保存到 `tests/results`）。来源：本次检查；`CHANGELOG.md` [0.1.1]「Verified」。
- [CONFIRMED] **v0.1.1 没有新的 Live 基准。** 当前保留的 Live 结果整体上属于 v0.1.0 基准（2026-12-16）；补丁后的说法只能引用结构/单元测试和规范审计，不能引用 v0.1.0 分数作为 v0.1.1 的实测结果。来源：`CHANGELOG.md` [0.1.1]「Not claimed」；`README.md`「Testing」。
- [CONFIRMED] v0.1.1 规则修订源于对两篇试验评审的质量审计，但审计报告与那两次评审没有保存在 `tests/results/`；本次没有自动重写它们。来源：`CHANGELOG.md` [0.1.1]；开发讨论记录。
- [UNKNOWN] v0.1.1 能否在真实新评审中有效消除缺前文扣分、引文错误、片段评分和优先级漂移，需要新的真实文本试评验证；不能由“规范已更新”推出“模型行为已稳定验证”。
- [IMPLEMENTED] **v0.1.2（2026-12-18 工作树，2026-12-19 公开发布）**：修复校准分析函数接受未校验对象、历史 `notes` 非字符串被静默字符串化、CLI 忽略未知/错位参数；安装脚本排除仅用于仓库开发的 `AGENTS.md`（与 `.dsh` 等一致），并加安装输出行为测试；新增可选 Hybrid review（第 3 节标准 3.7 / 深度 3.9 双视角子节，不新增分数或一级章节）；补充空/仅元数据/未读完长文本的 fail-closed 规范；评分权重、锚点、等级、总分公式、`scoring_method` 和原有五种专项模式均不变。来源：`CHANGELOG.md` [0.1.2]；提交 diff。
- [TESTED] **当前机械检查（2026-12-18）**：`npm run check` 通过；结构校验 40 个必需文件、0 错误、0 警告；27 个单元测试通过、0 失败（本环境实际运行；测试临时目录不保留）。覆盖前述机械检查清单，并确认 `package.json`/`rubric.json`/`SKILL.md` 版本为 `0.1.2`、`scoring_method` 仍为 `six-dimension-100-v1`。来源：本次执行输出；`CHANGELOG.md` [0.1.2]「Verified」。
- [TESTED] **安装副本（2026-12-18）**：实际 DSH 副本位于工作区根 `.dsh/skills/novelcritic`（不是仓库内 `.dsh`）；已用 `scripts/install-skill.mjs --dest <工作区副本> --force` 更新。重装后 44 个文件与仓库对应文件逐字节一致，`SKILL.md`/`package.json`/`rubric.json` 为 `0.1.2`，不含 `AGENTS.md`、`.dsh` 或 benchmark（仅保留 `tests/results/README.md`）；`validate-skill.mjs` 结构校验 40 文件 / 0 错误 / 0 警告；父 `.dsh` 下其他条目未被改动。来源：本轮安装与校验输出。
- [TESTED] **v0.1.2 五项必需 Live 回归 + 默认路径附加检查（2026-12-18，非正式基准）**：在 6 个独立、全新的非 fork subagent 上下文（同一默认 reviewer 模型）中，每个上下文只阅读已安装的 v0.1.2 副本和一份哈希未变的中性输入副本，各运行一次；未手动修改输出：
  - Hybrid Standard：《灯罩上的裂纹》92/100（17+18+14+18+15+10=92）；九段 + 3.7 含 `编辑视角评价`、`读者视角评价`、一致/轻重差异说明；编辑视角指出结尾便利与两处局部措辞，读者视角按顺读体验认为不一定被同一处带出戏；单一一组六维分；59/59 外层引文逐字匹配输入（忽略空白）。
  - Hybrid Deep：同章 91/100（18+18+14+18+14+9=91）；九段 + 3.1–3.9，3.9 含两视角与一致/局部体验差别说明；编辑与读者总体判断一致，仅对“我修”的指代/双关和失言后直释有局部侧重；单一一组评分；63/63 引文匹配。
  - Reader-only：《门后的账》输出读者记录；无六维分、总分、等级或出版建议；22/22 引文匹配。
  - Strict-editor：《雨夜客栈》75/100（14+14+12+15+13+7=75），标准九段；无 3.7 或任何混合审阅标签；49/49 引文匹配。
  - Continuity check：《蓝焰》对照已给 canon；无评分；5 项确认冲突与开放疑问、材料不足分开；50/50 引文匹配。
  - 额外默认标准路径：同《灯罩上的裂纹》93/100（18+18+15+18+15+9=93），九段 + 3.1–3.6，无任何混合审阅子节/标签；36/36 引文匹配。出现一处无关措辞笔误“连载回读者假设”，不影响模式隔离和算术。
  - 原始报告、输入哈希、提示说明与本地机械审计保存在被 `.gitignore` 排除的 `tests/results/.staging/v0.1.2-live/`（`SUMMARY.md`、`audit.json`、`meta.json`、6 份 `outputs/*/report.md`）；未改动 tracked `tests/results/` 或历史基准。
  - 限制：每项仅一次、同一默认 reviewer 模型、非持久化独立 DSH Session、非受控重复/评分稳定性基准；引文自动审计只检查外层中文引号内文本是否为输入子串（忽略空白），不证明语义判断普遍正确；测试仅覆盖本轮样例，不能推广到所有模型或长文本。
- [CONFIRMED] **v0.1.2 没有新的正式 Live 基准。** v0.1.0 的基准和分数仍只代表 v0.1.0（2026-12-16）；v0.1.2 的机械检查与这些单次隔离上下文回归不能冒充正式评分校准结果。来源：`CHANGELOG.md` [0.1.2]「Not claimed」。

## 4. 尚未验证的假设与缺口

- [UNKNOWN] 模型/版本差异：其他模型、采样参数、上下文长度下的分数稳定性与偏差。
- [UNKNOWN] 真实文本与长章节：当前证据主要来自短合成文本与少量真实试评；不能推广到任意长篇小说。
- [UNKNOWN] 严格持久化独立 Session 的一致性；当前仅验证隔离评审上下文。
- [UNKNOWN] 其他 Agent Skills 客户端的发现、加载和报告行为；当前只在 DSH 上验证。
- [UNKNOWN] 所有专项模式与历史持久化的端到端 Live 覆盖；v0.1.2 已做 Hybrid Standard/Deep、reader-only、strict-editor、continuity 及 default-standard 各一次隔离上下文回归，volume-structure、version-comparison、历史持久化等尚无完整 Live 验证。
- [UNKNOWN] 产品内置的自动引文验证器及自动审查报告结构验证器：截至 v0.1.2 仍不存在，只有规范与人工/模型自检；本轮本地 `audit.json` 为验证用的临时脚本产物，不是产品功能。现有机械测试对报告质量主要是规范/模板文本契约检查，安装器和脚本行为另有实际执行测试；实际模型输出由本轮 Live 回归人工/机械抽检，不构成自动化保证。
- [CONFIRMED] README 当前记录的 DSH 验证版本是 `0.3.0-rc.2`；2026-12-18 实际运行时检查为 `0.3.0-rc.3`（Electron Node `v24.22.3`，shell Node `v24.21.0`）。v0.1.2 本轮做的是当前 DSH 环境下的单次隔离上下文回归（见上），针对 `0.3.0-rc.3` 的完整/重复 Live 兼容性与评分基准仍未记录，标为 `[UNKNOWN]`。来源：`README.md`「Status」「Requirements and compatibility」；本次 DSH Runtime 与 Live 回归记录。
- [CONFIRMED] 测试结果不能被描述为普遍稳定或普遍有效；分数是模型依赖的、有证据的结构化判断。

## 5. 主要来源

`tests/results/FINAL-TEST-REPORT.md`；`tests/results/meta/manifest.json`；`tests/results/README.md`；`tests/fixtures/README.md`；`tests/*.md`；`tests/unit.test.mjs`；`CHANGELOG.md`；`README.md`；`package.json`；本次 `npm run check`、安装校验、`tests/results/.staging/v0.1.2-live/` 的 6 份原始报告与 `audit.json`，以及 DSH 环境检查。

## 6. Recall Engine 研究实验（2026-12-18/19；不是 NovelCritic 产品基准）

- [TESTED] **Pre-001（2026-12-18）**：单会话长上下文，33 章，无压缩；18 道回忆题中 1 个重大材料错误、2 个轻微不精确、15 个正确/基本正确；会话含非实验历史，非干净基线。详见 `RECALL_ENGINE.md`。
- [TESTED] **Pre-002（2026-12-18 深夜至 2026-12-19 凌晨）**：A 无前文、B 完整前文、C 独立准备结构化记忆后仅用记忆+目标章；均为 NovelCritic v0.1.2 Hybrid Review · Deep 的独立非 fork subagent 上下文（不是顶层持久会话、非 OS 隔离；审计路径白名单）；统一 30 道冻结题在审阅后封闭作答。三组审阅 82/82/84；核心前文衔接核对 0/8、8/8、7/8；记忆测试 2/60、60/60、54/60（A 28 题明确不确定、0 错；B 全对；C 24 正确、6 部分、0 错）；C 引文完整原文复核 109/110，1 处记忆概括被加引号。
- [TESTED] **Token**：审阅+测试合计 A 1,029,884、B 7,584,029、C 6,251,544；C 构建+审阅 5,861,630 比 B 审阅 7,121,679 少 17.69%；C 目标审阅比 B 目标环节少 68.33%；C 构建成本按本次口径约在第一次后续目标章审阅摊平（0.513 次）；缓存读占绝大多数，未计算货币成本。原始 Token 记录存于本地私有 `_recall-pre002/token-summary.json`。
- [CONFIRMED] 这批数据不替代 v0.1.0/v0.1.2 的 NovelCritic 产品测试，也不是正式公开基准；原始小说、结构化记忆文件、逐题答案、完整报告、会话日志及 manifest 全部留在工作区私有目录，不进仓库。

## 记录日志

- 2026-12-18 — 初建；记录 v0.1.0 基准、v0.1.1 机械验证与未验证假设。
- 2026-12-18 — 记录 v0.1.2：26 项机械测试全部通过；hybrid/reader-only/strict-editor/continuity 各一次隔离上下文冒烟通过形态检查；正式 Live 基准仍停在 v0.1.0。
- 2026-12-18 — 第二阶段验证：安装副本更新为 0.1.2 且 44 文件逐字节一致；安装脚本排除 `AGENTS.md` 并加测试，27 项机械测试通过；6 项隔离上下文回归完成（含 Hybrid Standard/Deep 与默认路径隔离），原始输出在 ignored staging，正式基准仍停在 v0.1.0。
- 2026-12-19 — 发布前复跑 `npm run check`：结构校验通过、27 项通过；记录 Recall Engine Pre-001/Pre-002 研究摘要与限制；产品基准仍为 v0.1.0，未新增正式 Live 基准。
