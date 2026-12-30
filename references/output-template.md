# Report templates

Produce the report in the user's language. Keep the same nine sections and the same order. The Chinese headings below are canonical; use the English equivalents when writing in English.

Both modes report the same score for the same text and evidence. **Standard** is the default, compact report. **Deep** expands the evidence, reasoning, scene/structural analysis, continuity detail, and revision guidance. Neither mode may omit a required section, invent a third strength/issue, or present a rewritten chapter.

## Rules that apply to every report

- Describe a shared finding once and cross-reference it. A second perspective adds experience, not corroboration. Carry the original confidence into sections 7 and 8. Do not turn a verification request into a required correction or deduct twice for the same effect. Language observations may be errors, comprehension problems, optional polish or style worth keeping. Leave a defect slot empty when appropriate.
- Before delivery, trace each action in sections 5, 7 and 8 to its evidence. For suspected errors (including inconsistent terms), retain the qualifier in every occurrence and request verification only. Split them from confirmed fixes. Only prescribe a change if the evidence rules out plausible alternatives.

- For a fully scored review, show the six dimension scores, maxima, and bands. Show the arithmetic: `17 + 17 + 13 + 16 + 12 + 8 = 83`.
- Use short, exact quotations. Every quoted string must be a contiguous verbatim substring of the supplied text; paraphrases must not appear inside quotation marks. Before delivery, verify each quotation against the source, including pronouns, function words, numbers, and punctuation; when local scripts are available, `scripts/verify-quotes.mjs --source <file> --report <draft>` performs this textual check (it does not judge semantic support). If a quotation cannot be verified, replace it with an exact quotation or rewrite it as an unquoted paraphrase. A precise reference can replace a quotation when the point is about a pattern; quote at least one representative instance. Never reconstruct a quotation from memory. Use emphasis, not quotation marks, for reviewer coinages or section labels that are not source text.
- A strength or issue must carry its evidence in the same item. Do not create a separate "quotes" appendix that the reader has to match back.
- Separate "what the text does" from "what I would have done". Label preference as preference, not as an objective error.
- Section 4 lists up to three successful choices, not necessarily three. Section 5 lists up to three issues ordered by impact, not necessarily three. If the evidence supports fewer, use fewer and do not apologise or pad.
- Section 6 never changes the score in section 2.
- Section 7 uses P0, P1, P2, and P3 according to impact, not ease of repair.
- Section 8 uses one of the five recommendations and explains it. Section 9 explains confidence independently of the score.
- If one or more dimensions cannot be judged from the material, write "材料不足，暂不评分" in that dimension, do not issue an overall total, and say so in section 2. Do not turn the sum of only some dimensions into a 100-point total. A final recommendation may be "暂无法判断".
- For a declared unfinished chapter or fragment, do not issue an overall total. Score only dimensions the supplied material independently supports, and label each numeric score as provisional for the fragment (for example, `人物塑造 — 14/20（片段暂定）`). Mark unsupported dimensions "材料不足，暂不评分". Never deduct for events, relationships, character development, or rules the fragment has not yet reached, and do not invent scores to fill the six rows.
- In section 1, state the reader assumption: serialized returning reader, first-time reader / standalone assessment, or unspecified. For later-volume chapters, assume a returning reader who has read earlier material unless the user requests a new-reader or standalone assessment; do not assume perfect recall, require the chapter to recap old setup, or deduct merely because prior chapters or setting material were not supplied.
- For suspected coinages or typo-like wordings without a clear standard form, point to the specific collocation problem and mark it as "疑似搭配问题，请作者确认原词". Do not offer multiple semantically divergent replacements unless the context supports one. Clear errors can still receive ordinary copy-editing suggestions.
- Do not include a polished replacement chapter. If the user explicitly asks for revision help after the review, label any illustration "可选示例，非必须修改", keep it brief, and do not claim to have edited any file.
- Only for an explicitly requested hybrid review, add the dual-perspective subsection from "Hybrid review subsection" inside section 3 (3.7 in the standard report, 3.9 in the deep report). Keep all nine top-level sections, the six scores, and the total unchanged. Do not add this subsection to the default report or other modes.

## Standard report skeleton

Use this by default. It should be readable in one sitting and should not repeat the same observation in multiple sections.

```markdown
# 《章节名》评审（标准报告）

## 1. 基本信息

- 章节 / 范围：
- 材料完整度：
- 已提供前文：是 / 否 / 部分
- 已提供设定集：是 / 否 / 部分
- 已提供整卷大纲：是 / 否 / 部分
- 类型与目标读者（如已知）：
- 读者假设：追更读者 / 首次阅读者或独立阅读评估 / 未指定
- 评审模式 / 报告模式：默认 / 标准（混合审阅写「混合审阅（编辑视角 + 读者视角）」）

## 2. 综合评分

**总分：83 / 100 — 较好（Good）**

| 维度 | 得分 | 满分 | 等级 |
|---|---:|---:|---|
| 情节与结构 | 17 | 20 | 良好 |
| 人物塑造 | 17 | 20 | 良好 |
| 叙事与节奏 | 13 | 15 | 良好 |
| 语言与表达 | 16 | 20 | 良好 |
| 世界观与一致性 | 12 | 15 | 良好 |
| 阅读体验 | 8 | 10 | 良好 |

计算：17 + 17 + 13 + 16 + 12 + 8 = **83**

- 主要加分原因：一句，指向最突出的文本表现。
- 主要扣分原因：一句，指向影响最大的问题。

> 若材料不足：写「总分：未给出」并说明缺失的维度；不要展示部分维度之和冒充总分。

## 3. 六维度详细评价

### 3.1 情节与结构 — 17/20（良好）

- 主要优点：
- 主要问题（没有就写「本项未发现明显问题」）：
- 文本依据：
- 扣分理由（无扣分则说明「未因……扣分」）：

### 3.2 人物塑造 — 17/20（良好）

...

### 3.3 叙事与节奏 — 13/15（良好）

...

### 3.4 语言与表达 — 16/20（良好）

...

### 3.5 世界观与一致性 — 12/15（良好）

...

### 3.6 阅读体验 — 8/10（良好）

...

### 3.7 编辑视角与读者视角（仅混合审阅）

- **编辑视角评价：** 从叙事逻辑、人物塑造、情节结构、文笔与表达、节奏控制、设定一致性等方面给出创作层判断；附原文依据与可改进处。
- **读者视角评价：** 在「读者假设」下，按阅读顺序说明理解难度、信息混淆、人物/事件记忆负担、情节衔接、阅读中的疑惑，以及阅读体验与情绪反馈；区分原文所示、可能反应与推断。
- **视角一致或分歧说明：** 一致则简述；分歧则分别保留两种判断并解释原因，不平均、不强行合并、不因此改分。

## 4. 最成功的三个地方

按证据强度排序。每项一行到两行，并附短引文或精确指向。不足三项就少写。

1. ...
2. ...

## 5. 最值得注意的三个问题

按影响排序，不按修改难度排序。每项标注 P0–P3，并附依据。

1. **[P?]** ... — 依据：「……」
2. ...

## 6. 整卷贡献

推进关系 / 主线 / 伏笔 / 必要性的判断。若缺少整卷信息，明确写：

> 暂无法完整评价整卷贡献。

然后只陈述现有材料能支持的部分。

## 7. 修改优先级

- **P0**：无 / ……
- **P1**：无 / ……
- **P2**：无 / ……
- **P3**（审美选择，不建议强制修改）：无 / ……

## 8. 最终结论

**建议：小修即可（Light edit）。** 理由：……

（在「可以进入终稿 / 小修即可 / 建议局部重写 / 建议重新设计章节结构 / 暂无法判断」中选择并说明。）

## 9. 评审置信度

**中。** 理由：…… 若要提高置信度，需要：……
```

### Compactness for the standard report

- Keep the basic-information block to the facts that change how the review should be read.
- One decisive strength and one decisive problem per dimension is usually enough. Do not add a second observation merely to fill a template.
- Sections 4 and 5 should not restate every dimension; they name the largest, most memorable, or most costly items.
- Do not duplicate a long quotation in sections 3 and 5. Quote once and refer to it.
- A standard report is not a lower-confidence or less rigorous report. If a claim needs deep analysis to be responsible, use the deep report or mark the uncertainty.

## Deep report skeleton

Use when the author explicitly asks for a deep review, when the work is being prepared for submission, or when a structural/continuity problem needs careful reasoning. It keeps the same nine sections and score rules.

```markdown
# 《章节名》评审（深度报告）

## 1. 基本信息

- 章节 / 范围：
- 材料清单（前文、设定集、大纲、版本、类型/目标读者）：
- 读者假设：追更读者 / 首次阅读者或独立阅读评估 / 未指定
- 材料完整度与评价边界：
- 评审模式 / 报告模式：默认 / 深度（混合审阅写「混合审阅（编辑视角 + 读者视角）」）

## 2. 综合评分

[same table and arithmetic as the standard report]

**主要加分原因：**

**主要扣分原因：**

## 3. 六维度详细评价

### 3.1 情节与结构 — 17/20（良好）

- 本章叙事任务：
- 因果链与冲突：
- 转折与铺垫：
- 结构与信息安排：
- 优点与文本依据：
- 问题、影响与文本依据：
- 得分理由：

### 3.2 人物塑造 — 17/20（良好）

- 人物目标、已知信息与处境：
- 行为可信度与主动性：
- 辨识度与人物差异（可用去掉人名的对话测试）：
- 关系推进与情绪变化：
- 优点 / 问题 / 证据 / 得分理由：

### 3.3 叙事与节奏 — 13/15（良好）

- 视角与信息边界：
- 场景转换：
- 节奏、重复与注意力控制：
- 优点 / 问题 / 证据 / 得分理由：

### 3.4 语言与表达 — 16/20（良好）

- 句法与节奏：
- 用词准确性与描写效率：
- 对话辨识度：
- 病句、歧义、机械错误：
- 风格是否稳定、是否符合本章意图：
- 优点 / 问题 / 证据 / 得分理由：

### 3.5 世界观与一致性 — 12/15（良好）

- 已确认设定及其来源：
- 与正文事实核对：
- 人物信息边界：
- 时间线、物品、能力、组织、关系：
- 未解释项 / 明确冲突 / 待确认项：
- 优点 / 问题 / 证据 / 得分理由：

### 3.6 阅读体验 — 8/10（良好）

- 注意力升温与下降处：
- 情绪反馈与记忆点：
- 继续阅读的动力：
- 哪些反应可能属于个人偏好：

### 3.7 场景与结构综合分析

- 每个场景的目标→冲突→结果（如适用；不强制所有场景都冲突）：
- 场景是否承担独立功能：
- 本章任务与结尾方式是否匹配：
- 如果存在结构问题，说明它如何影响后续，而不是只给「节奏不好」的标签。

### 3.8 人物行为与连续性专项

- 关键选择的当时信息：
- 依据设定集/前文的核对结果：
- 明确的矛盾、未解释项、暂无法判断项：
- 未提供设定集时，明确说明只能就本章内部一致性作判断。

### 3.9 编辑视角与读者视角（仅混合审阅）

- **编辑视角评价：** 展开叙事逻辑、人物塑造、情节结构、文笔与表达、节奏控制、设定一致性及创作层面的可改进处；附原文依据。
- **读者视角评价：** 说明读者假设与阅读位置，按阅读顺序展开理解难度、信息混淆、人物/事件记忆负担、情节衔接、阅读中的疑惑与情绪反馈；区分原文依据、可能反应和个人推断。
- **后续材料说明（如已提供）：** 说明后续材料如何影响当前判断，不假装不知道已提供剧情，也不把后续材料当作读者阅读当时已经知道的信息。
- **视角一致或分歧说明：** 一致则简述；分歧则分别保留编辑判断与读者判断，解释原因，不平均、不强行合并、不因此改分。

## 4. 最成功的三个地方

1. **……** — 证据：「……」；为何有效：……
2. ...

## 5. 最值得注意的三个问题

1. **[P?] ……** — 证据：「……」；影响：……；建议方向：……
2. ...

## 6. 整卷贡献

- 本章存在是否必要：
- 是否重复其他章节的功能：
- 对人物关系、主线、伏笔、世界观的作用：
- 对后续章节的实际影响（有依据才写）：
- 材料限制：

## 7. 修改优先级

按 P0–P3 分组；每个问题写清「问题—证据—为什么重要—可选修改方向」，但不要替作者重写整章。P3 不要求执行。

## 8. 最终结论

**建议：……** 理由：……；如果作者只做一项修改，优先处理：……（若有依据）。

## 9. 评审置信度

**高 / 中 / 低。** 依据：……；主要不确定性：……；需要补充的材料：……
```

### Deep-report discipline

- Deep does not mean long for its own sake. Every added paragraph must add evidence, causal explanation, or a check.
- Full dimension analysis still follows the same anchors and bands. Do not invent extra dimensions or change weights.
- Scene and continuity analysis are diagnostic support, not new scores. Keep the six-dimension total unchanged.
- Detailed revision suggestions are advice. Distinguish a required correction (P0/P1) from an optional direction (P2) and from taste (P3). Do not present a rewrite as the only legitimate solution.
- If the author asks for more than three issues, keep the top three in the required section and put additional lower-impact observations in a clearly labeled appendix, not in the scored core.

## Hybrid review subsection (only when explicitly requested)

Hybrid review is one reviewer using two explicitly labeled perspectives inside section 3. It is not two agents, not a second scorecard, and not a change to the default report. Use the subsection below as 3.7 (standard) or 3.9 (deep), keeping the nine top-level sections and all scores unchanged. State the reader assumption from section 1 again in the reader block; do not switch assumptions silently.

```markdown
### 3.7 / 3.9 编辑视角与读者视角（仅混合审阅）

- **编辑视角评价：**
  - 创作层判断（叙事逻辑 / 人物塑造 / 情节结构 / 文笔与表达 / 节奏控制 / 设定一致性）：
  - 原文依据：
  - 可改进处（与审美偏好分开）：
- **读者视角评价：**
  - 读者假设与阅读位置：
  - 理解难度 / 信息混淆 / 人物与事件记忆负担 / 情节衔接：
  - 阅读中的疑惑、体验与情绪反馈：
  - 依据与推断边界（区分原文所示、可能反应与个人推断）：
- **视角一致或分歧说明：**
  - 一致：……（若确无分歧，不为制造差异而硬写）
  - 分歧（如有）：编辑判断为……；读者判断为……；分歧原因是……；两种判断均保留，不合并为一个结论，也不因此改变分数。
```

Apply these checks before delivery:

- Both `编辑视角评价` and `读者视角评价` are present and clearly labeled; the reader block addresses comprehension, memory burden, transitions, questions while reading, and emotional/reading experience.
- The reader perspective does not pretend the reviewer is ignorant of supplied later plot, outline, or canon. It separates what the text has made available at a reading position from what the reviewer knows from later supplied material.
- A disagreement is kept and explained; when the perspectives agree, say so briefly. Never force a difference, average the views, or change the six-dimension scores because of this subsection.
- Reader reactions are plausible single-reviewer judgments with evidence and uncertainty labels, not fabricated audience data or a second set of scores.

## History record JSON

Use only when the user asks to save the review or a history file is already configured; an ordinary review does not include a history JSON block by default. Never overwrite an old record. Re-reviews point back to the previous review ID. A review with any unscored dimension has no total and must not be written to formal history; never invent dimension scores to satisfy the schema.

```json
{
  "review_id": "optional-stable-id",
  "chapter": "第 3 章 灯罩上的裂纹",
  "chapter_version": "v1",
  "reviewed_at": "2026-12-16T00:00:00+08:00",
  "report_mode": "standard",
  "confidence": "medium",
  "review_mode": "default",
  "is_rereview": false,
  "previous_review_id": null,
  "scores": {
    "plot_structure": 17,
    "character": 17,
    "narrative_rhythm": 13,
    "language": 16,
    "world_consistency": 12,
    "reading_experience": 8
  },
  "strengths": ["..."],
  "issues": ["..."],
  "scoring_basis": ["..."],
  "text_sha256": "optional 64-character hash of the reviewed text",
  "notes": "optional"
}
```

`strengths`, `issues`, and `scoring_basis` are arrays of short strings. `scoring_basis` requires at least one item when the record is saved. The script adds `maxima`, `total`, `grade`, `grade_zh`, `scoring_method`, and `recorded_at`. The `text_sha256` field is optional but useful for proving which text a score belongs to. Use a distinct `chapter_version` when the text has changed substantially; a re-review creates a new record even when the version is unchanged.

Command form:

```sh
node scripts/history.mjs append --file novelcritic-reviews/evaluation_history.json --input record.json
```

If the environment cannot run scripts or write files, output the JSON in a fenced block and tell the user to save it manually; do not claim it was recorded.
