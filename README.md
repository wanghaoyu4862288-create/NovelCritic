# NovelCritic

**Evidence-Based AI Novel Reviewer** — a portable Agent Skill for structured, traceable, comparable fiction review.

> NovelCritic provides structured, traceable, repeatable evaluation to help authors understand how a work performs. It does not decide what a work is worth, and AI cannot objectively judge literary value.

**Status:** v0.1.2, bug-fix and hybrid-review guidance patch. It is verified in DeepSeek Harness (DSH) 0.3.0-rc.2 and conforms to the Agent Skills `SKILL.md` format. The six dimension weights, scoring anchors, grade bands, total formula, and `scoring_method` are unchanged from v0.1.0. v0.1.2 adds an optional hybrid review contract and fixes calibration, history, and CLI edge cases without changing existing review modes. The v0.1.0 benchmark baseline and its limitations remain recorded in [`tests/results/FINAL-TEST-REPORT.md`](tests/results/FINAL-TEST-REPORT.md); that baseline predates these patches and was not re-run. No live benchmark has yet been run for the hybrid guidance. The recorded live reviews were run in isolated reviewer contexts, not newly created persistent DSH sessions; the report documents that scope and the remaining calibration questions.

## What it is

NovelCritic is a review skill for web novels, light novels, and long-form fiction. It reads a submitted chapter or excerpt and produces:

- a fixed six-dimension score out of 100;
- traceable textual evidence for its main praises and deductions;
- a separate assessment of the chapter's contribution to the volume;
- P0–P3 revision priorities and a publication recommendation;
- a confidence rating tied to how much material was supplied;
- optional append-only review history and a repeatable calibration routine.

It is **not** a novel generator, an automatic rewriter, a copyeditor, an outline builder, or a replacement for a professional editor. By default it reads and reports. It does not modify manuscript files or produce a replacement chapter.

## What it solves

AI review often fails in predictable ways: scores drift, every chapter lands in the 80s, praise is vague, flaws are manufactured to look rigorous, a quiet chapter is judged by the rules of a climax, missing earlier chapters are treated as plot holes, and personal taste is presented as objective defect.

NovelCritic addresses those failures with a fixed scale, explicit non-penalties, a mandatory evidence pass, a material-scope statement, separate whole-volume judgment, and a calibration history. The aim is not a perfect score. It is a review you can audit and compare over time.

## Core features

- **Six fixed dimensions:** plot/structure, character, narrative/pacing, language, world/consistency, reading experience.
- **Arithmetic totals:** the total is the sum of six integer scores. No curving, reweighting, or impression scoring.
- **Evidence discipline:** meaningful judgments cite an exact phrase, a canon rule, or a precisely located pattern. Unsupported judgments become questions, not deductions.
- **Scope honesty:** the report states whether prior chapters, a setting bible, or an outline were supplied. Partial material can yield a partial review; a total is not issued unless all six dimensions can be scored.
- **Genre and intent respect:** deliberate quiet scenes, ambiguity, unusual structure, plain prose, and unresolved clues are not automatically defects.
- **Whole-volume separation:** setup can be necessary without being a flaw, and a beautiful chapter can be structurally redundant. The two judgments are reported separately.
- **Calibration support:** append-only history, reference chapters, re-review lineage, and stability-test protocols.
- **Portability:** plain Markdown, relative resource loading, no network or vendor API dependency, no third-party packages.

## Scoring model

| Dimension | 中文 | Max |
|---|---|---:|
| Plot and Structure (`plot_structure`) | 情节与结构 | 20 |
| Character (`character`) | 人物塑造 | 20 |
| Narrative and Pacing (`narrative_rhythm`) | 叙事与节奏 | 15 |
| Language and Expression (`language`) | 语言与表达 | 20 |
| Worldbuilding and Consistency (`world_consistency`) | 世界观与一致性 | 15 |
| Reading Experience (`reading_experience`) | 阅读体验 | 10 |
| **Total** | **总计** | **100** |

Each dimension maps by percentage to Excellent / Good / Competent / Weak / Seriously deficient (90 / 80 / 70 / 60%). Overall bands range from **Seriously deficient (0–59)** to **Exceptional (95–100)**. The full anchors and non-penalties are in [`references/scoring-rubric.md`](references/scoring-rubric.md); the machine-readable source is [`rubric.json`](rubric.json).

## Report modes

| | Standard (default) | Deep |
|---|---|---|
| Required sections | All nine, in order | All nine, in order |
| Evidence | One decisive strength/problem per dimension, short quotes | Expanded evidence, scene/structure analysis, behavior and continuity checks |
| Length | Compact; avoids repetition | Longer only where it adds evidence or reasoning |
| When to use | Routine chapter check-ins | Submission prep, structural trouble, continuity questions, detailed revision planning |

Both modes use the same scale and must agree on the same text. Neither mode forces three strengths or three issues. The full template is [`references/output-template.md`](references/output-template.md).

**Hybrid review** is an optional scored variant of either depth, not a change to the default reports. It keeps the nine top-level sections and one score set, and adds a clearly labeled `编辑视角评价 / 读者视角评价` subsection inside section 3 (`3.7` standard, `3.9` deep). The two perspectives can agree or disagree; disagreements are retained and explained, never averaged or manufactured. A saved hybrid review still uses `report_mode: standard|deep` and sets `review_mode: hybrid`.

### Specialized modes

Ask for one explicitly:

- **Reader-only** — reactions, not scores.
- **Strict editor** — a focused defect audit without manufactured severity.
- **Hybrid review** — one scored report with distinct editor and reader perspectives inside section 3; no second agent, no second total, and no forced disagreement.
- **Volume structure** — multi-chapter structure, arcs, repetition, pacing, payoffs, and necessity.
- **Continuity check** — facts, knowledge, timeline, objects, abilities, and world rules; no scores.
- **Version comparison** — actual changes, gains, regressions, style drift, and preference; blind when requested.

See [`references/modes.md`](references/modes.md).

## Requirements and compatibility

- **Reviewing:** the text to review, plus any context you want checked. No network, server, MCP tool, or package installation is needed.
- **Optional tools:** Node.js 20+ for the scoring, history, calibration, validation, and install scripts. They use only Node built-ins. If scripts are unavailable, a review still works and the report/history JSON can be produced manually.
- **Agent Skills format:** YAML frontmatter with `name` and `description`, optional `license`, `compatibility`, and `metadata`, plus on-demand `references/`. This package keeps `SKILL.md` concise and puts detailed rules in referenced files.
- **DSH:** tested with DSH 0.3.0-rc.2. DSH discovers this skill in `<workspace>/.dsh/skills/novelcritic/` or `~/.dsh/skills/novelcritic/`, parses `name`, `description`, `whenToUse`, invocation flags, and the nested `metadata` map, and resolves referenced files relative to the skill directory.
- **Other Agent Skills clients:** the package is written to the open format, but this release has not been executed against each client. Install it into the client's skills directory under the folder name `novelcritic`; consult that client's documentation. No client-specific tool calls are hard-coded.
- **DSH-specific differences:** DSH adds frontmatter controls such as `disable-model-invocation` and `user-invocable`, and supports `whenToUse`; these are not required here. DSH's loader does not surface the portability fields `license`, `compatibility`, or `allowed-tools` as runtime behavior, but they are kept for open-spec clients. This package relies only on `name`, `description`, and relative resource files in the common core. Exact observations are in [`REFERENCE_RESEARCH.md`](REFERENCE_RESEARCH.md).

## Installation

From the repository root, with Node.js 20+:

```sh
# DSH user scope (all workspaces)
node scripts/install-skill.mjs --dest "$HOME/.dsh/skills/novelcritic"

# DSH project scope (current workspace only)
node scripts/install-skill.mjs --dest .dsh/skills/novelcritic

# Any other Agent Skills client: pass its skills directory
node scripts/install-skill.mjs --dest "<client-skills-dir>/novelcritic"
```

Use `--force` to replace an existing installed copy. The installed directory must be named `novelcritic`. The install script copies the package contents but excludes `.git`, `.dsh`, `node_modules`, `.github`, `AGENTS.md`, and `tests/results` (apart from `tests/results/README.md`).

Manual installation is equivalent: copy the package contents into `<skills-dir>/novelcritic/` so that `<skills-dir>/novelcritic/SKILL.md` exists. If your client already has the skill loaded, load it again or start a new session.

No `npm install` is required. The optional test commands run with Node's built-in test runner.

## Usage

Point your agent at a chapter and ask for a review. You can paste the text, attach a file, or reference a path. Minimal examples:

```text
Review this chapter with NovelCritic. This is chapter 7 of a serialized fantasy novel; chapters 1–6 are attached. No setting bible was written. Use the standard report.
```

```text
Use NovelCritic's deep report on the attached chapter. I also have the volume outline and the last chapter; judge the chapter's whole-volume contribution separately from its six-dimension score.
```

```text
Compare these two versions of chapter 3 using NovelCritic's version-comparison mode. Treat them as A and B and don't assume one is newer.
```

```text
Give me a reader-only reaction to this opening. Do not score it.
```

```text
Use NovelCritic's hybrid review on this chapter with the standard report. Keep editor perspective and reader perspective distinct; if they disagree, explain both instead of merging them.
```

Good inputs:

- state the review mode and report depth if you want something other than the default;
- for a hybrid review, state the same reader assumption (returning reader or first-time reader) you want both perspectives to use;
- supply prior chapters/canon/outline when you want continuity or whole-volume claims;
- do not tell the reviewer what score you expect; if you want a blind comparison, hide version labels;
- for a workshop-like result, ask for one issue at a time or a deep report rather than several shallow passes.

The skill writes a history record only when you ask to persist or a history file is already configured. Otherwise it returns the report and, where useful, a JSON record you can save yourself.

## Review history and calibration

Keep review data in your author workspace, not inside the installed skill. A conventional location is `novelcritic-reviews/evaluation_history.json`.

```sh
node scripts/history.mjs init --file novelcritic-reviews/evaluation_history.json
node scripts/history.mjs append \
  --file novelcritic-reviews/evaluation_history.json \
  --input record.json
node scripts/history.mjs list --file novelcritic-reviews/evaluation_history.json
```

History is append-only. A re-review is a new record linked by `previous_review_id`; an old score is never overwritten. The schema, reference chapters, and version rules are in [`references/calibration.md`](references/calibration.md).

The calibration protocols live in [`tests/`](tests/):

1. [`consistency-test.md`](tests/consistency-test.md) — same text, three fresh sessions.
2. [`quality-ladder-test.md`](tests/quality-ladder-test.md) — three quality tiers with hidden labels.
3. [`version-comparison-test.md`](tests/version-comparison-test.md) — blind version comparison.
4. [`blind-review-test.md`](tests/blind-review-test.md) — no context; evidence and caution.

Test fixtures are in [`tests/fixtures/`](tests/fixtures/), and the analysis tool is `scripts/calibration.mjs`.

## Testing

Run the mechanical checks with no dependencies:

```sh
npm run check
```

This validates the package structure, frontmatter, rubric/table consistency, score arithmetic, grade boundaries, history immutability, calibration calculations, CLI failure modes, and the documented hybrid-review/report contract. The included GitHub Actions workflow runs it on Node 20, 22, and 24.

The **live** tests require independent reviewer contexts; they cannot be run as a pure unit test. The v0.1.0 baseline was executed in isolated reviewer contexts. Its raw reports, inputs, and structured scores are kept under [`tests/results/`](tests/results/), with the analysis in [`FINAL-TEST-REPORT.md`](tests/results/FINAL-TEST-REPORT.md). The illustrative numbers in [`examples/sample-calibration.md`](examples/sample-calibration.md) are invented for format demonstration and are not evidence.

For v0.1.2, single-pass isolated-context Live regression covered Hybrid Standard, Hybrid Deep, Reader-only, Strict-editor (standard), and Continuity, plus an extra default-standard mode-isolation check. All six completed: the hybrid reports kept one score set and both labeled perspectives, Reader-only and Continuity stayed unscored, and default/Strict-editor did not acquire the hybrid subsection. Raw reports are kept in ignored local staging; these are qualitative single-run checks, not persisted-session calibration or stored benchmark evidence.

## Reference research, attribution, and license

Design research notes are in [`REFERENCE_RESEARCH.md`](REFERENCE_RESEARCH.md). The main references are:

- [Calliope Writing Skills](https://github.com/Calliope-Editor/writing-skills) — MIT; especially `beta-reader-panel`, `workshop-critique`, `agent-first-pages`, `scene-architecture`, and `prose-rhythm`.
- [review-loop](https://dsh-market-pro.com/en/skills/2dmurali-review-loop-skill-review-loop/) — MIT; independent reviewer, scored loop, and quality-gate process.
- [Agent Skills specification](https://agentskills.io/specification) — format and progressive-disclosure requirements.

These projects are research references, not dependencies. NovelCritic's rubric, workflow, report structure, scripts, examples, and test fixtures are original to this project. No third-party code, templates, or prose is copied. The reference projects' MIT notices are not bundled because their code and content are not redistributed here; the sources are credited above and in the research notes.

NovelCritic is released under the [MIT License](LICENSE).

## Project structure

```text
NovelCritic/
├── SKILL.md                      # Core instructions loaded by the agent
├── rubric.json                   # Machine-readable dimensions, bands, targets
├── README.md                     # This file
├── REFERENCE_RESEARCH.md         # Study of the three reference projects
├── LICENSE                       # MIT
├── CHANGELOG.md                  # Version history and known gaps
├── package.json                  # Optional scripts; no dependencies
├── references/
│   ├── scoring-rubric.md         # Dimension definitions, anchors, non-penalties
│   ├── evaluation-procedure.md   # Detailed checklist and evidence ledger
│   ├── calibration.md            # History, reference chapters, re-review, stability
│   ├── continuity-check.md       # Source hierarchy and conflict protocol
│   ├── output-template.md        # Standard/deep skeletons and record format
│   └── modes.md                  # Reader, strict, hybrid, volume, continuity, version
├── examples/
│   ├── sample-chapter.md         # Original synthetic chapter
│   ├── sample-review.md          # Deep worked report
│   ├── sample-standard-review.md # Standard worked report
│   └── sample-calibration.md     # Illustrative (non-empirical) calculations
├── tests/
│   ├── consistency-test.md
│   ├── quality-ladder-test.md
│   ├── version-comparison-test.md
│   ├── blind-review-test.md
│   ├── regression-test.md
│   ├── unit.test.mjs             # Node built-in tests
│   ├── fixtures/                 # Synthetic blind/quality/continuity texts
│   └── results/                  # v0.1.0 benchmark report and raw records; archive/ and .staging/ ignored
├── evals/
│   └── evals.json                # Agent Skills-style evaluation prompts
└── scripts/
    ├── score.mjs                 # Validate six scores and compute total/grade
    ├── history.mjs               # Append-only history and reference markers
    ├── calibration.mjs           # Repeat/ladder/version analysis
    ├── validate-skill.mjs        # Offline package checks
    └── install-skill.mjs         # Copy into a skills directory
```

## Known limitations

- **No objective measurement of literary value.** The scores are structured, evidence-based judgments. They remain model- and reviewer-dependent.
- **The bundled benchmark is a limited baseline.** The v0.1.0 report covers one model/version and short synthetic texts, and its live reviews used isolated reviewer contexts rather than separately persisted DSH sessions. It documents current stability targets, residual fixture ambiguities, and low-end calibration questions; it is not a guarantee of universal scoring stability.
- **Context limits.** Whole-volume contribution and continuity can only be judged from supplied material. Long novels may need retrieval or chapter summaries produced by the user's own tooling; NovelCritic does not invent a memory system.
- **Model and version effects.** Different models, prompts, or sampling settings can produce different reports. Stability targets are not guarantees.
- **Hybrid review is a prompt contract, not a calibrated audience model.** It uses one reviewer and one score set; it does not create two agents or a new runtime service. Mechanical checks cover the package, report contract, and history compatibility, while live calibration of editor/reader output remains future work.
- **No automatic continuity database.** It compares against supplied canon and summaries; it does not maintain a world-state database for you.
- **No line-level editing.** Revision suggestions are directions, not copyediting. It does not rewrite chapters or silently apply edits.
- **No platform-specific market scoring.** The six dimensions are craft-focused. Platform or market fit is a separate question and outside the default scale.
- **Other clients are unverified.** DSH is the tested host. Open-spec formatting is intended for portability, but each client's discovery and loader behavior should be checked.

## Roadmap

Planned, not claimed as done:

- repeat the baseline in separately persisted DSH sessions, on longer chapters and additional model versions;
- add more multilingual fixtures, including deliberately ambiguous and differently paced chapters;
- add optional adapters for running the live protocols in compatible agent environments;
- verify the skill against additional Agent Skills clients;
- expand the reference-chapter workflow without turning those chapters into imitation templates.

## 中文说明（辅助）

**NovelCritic 是什么：** 一个可移植的 AI 小说评审 Skill。它阅读章节，按固定六维度给出百分制评分，用原文证据解释加减分，并把「单章质量」和「对整卷的贡献」分开评价。它不写小说、不自动改稿、不生成大纲。

**定位：** 提供结构化、可追溯、可重复测试的评价，帮助作者理解作品表现，而不是替作者决定作品价值。AI 不能客观判断文学价值。

**评分：** 情节与结构 20、人物塑造 20、叙事与节奏 15、语言与表达 20、世界观与一致性 15、阅读体验 10，总分 100，权重固定。总分必须等于六项实际得分之和。详细档位与不得扣分的情况见 `references/scoring-rubric.md`。

**安装：**

```sh
node scripts/install-skill.mjs --dest "$HOME/.dsh/skills/novelcritic"
```

也可以把整个项目内容复制到 `<skills目录>/novelcritic/`，确保 `SKILL.md` 位于该目录下。项目级安装：`--dest .dsh/skills/novelcritic`。无需 `npm install`；评审本身不依赖网络或第三方工具。

**使用：** 直接说「用 NovelCritic 评审这一章，标准报告」，或明确要求深度报告、纯读者模式、严格编辑模式、混合审阅、整卷结构、连续性检查、版本对比。若要有依据地判断连续性或整卷贡献，需要提供前文、设定集或大纲。未提供时，报告会说明限制。若未提供可评审正文（缺失、空文本或只有标题/说明），不会编造分数，会请求补文；长文未读完时会说明实际覆盖范围。

**报告：** 默认标准报告包括规定的九个部分，篇幅紧凑；深度报告沿用同一套分数和证据标准，展开场景、结构、人物行为、连续性和修改方向。两种报告都不会为了凑数编造三个优点或三个问题。明确要求「混合审阅」时，仍是同一套九段结构和一组六维分数，只在第 3 节增加「编辑视角评价」「读者视角评价」及一致/分歧说明；不新增总分，不强行制造或合并观点差异。

**历史与测试：** `scripts/history.mjs` 维护追加式评审记录，旧记录不可覆盖；`tests/` 包含四项评分稳定性测试与回归测试；`npm run check` 做结构与算术自检。示例校准数字是格式演示，不是实际测试结果。v0.1.0 首次基准及其限制见 `tests/results/FINAL-TEST-REPORT.md`；本次 live 评审使用隔离的评审上下文，并非新建的持久化 DSH Session，详见报告。

**已知限制：** 评分是有证据的结构化判断，不是文学价值的客观测量；模型差异会影响结果；本次 v0.1.0 基准是单模型、短夹具的有限基线，且 live 评审采用隔离评审上下文，并非独立持久化 DSH Session；上下文不足会限制连续性/整卷判断；不提供自动改稿；其他 Agent 客户端尚未逐一实测。完整列表见上方英文部分。
