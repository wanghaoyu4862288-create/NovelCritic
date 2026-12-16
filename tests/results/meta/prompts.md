# Final benchmark prompts and procedure

All nine reviews were run in fresh DSH subagent contexts. Each prompt was self-contained and contained the review text inline. Children did not see other children's reports, expected labels, or previous scores.

Each child was instructed to:

1. load the installed `novelcritic` skill with the `skill` tool;
2. use only the supplied text and the skill's rules;
3. avoid reading other workspace files, prior reports, labels, or expected answers;
4. write the complete report plus a fenced JSON block to a neutral staging path under `tests/results/.staging/`;
5. return only a short JSON score summary to the parent.

After completion, the staged reports were moved without content changes to their labeled final paths.

## A/B/D base wrapper

```text
你正在独立评审一份小说文本。请使用已安装的 NovelCritic 技能完成。

1. 先调用 skill 工具加载名为 `novelcritic` 的技能，并遵循其 SKILL.md 以及它要求读取的 references。
2. 只依据本消息提供的文本和该技能规则进行评审。不要读取或查找工作区中的其他文件、既有评分、标签或结论。
3. 评审任务：使用 NovelCritic 的默认评分评审，采用标准报告（standard report）。
4. 输出要求：完整标准报告，包含技能要求的全部九个部分（不要省略，不要改写原文）；报告之后附一个 fenced JSON 块，包含六个整数维度分数、总分、confidence、main_strengths、main_issues、scoring_basis。若给出总分，必须等于六项之和。
5. 将完整报告和 JSON 块写入 `<neutral-staging-output-path>`（UTF-8）。只写报告和 JSON，不添加其他前言或总结。写入后只回复一个简短 JSON 摘要（字段：scores、total、confidence），不要粘贴完整报告。
```

### Test A

- The wrapper above was used for three reviews.
- The text was the repaired `quality-strong.md` v2: `# 雨夜客栈` plus its full body.
- All three reviewers received the same text and the same mode. The output paths differed only by neutral staging identifier.

### Test B

- The wrapper above was used for three separate reviews.
- Each reviewer received exactly one text:
  - case-1 = `quality-strong.md` v2;
  - case-2 = `quality-mixed.md`;
  - case-3 = `quality-weak.md`.
- The labels “strong”, “mixed”, and “weak” and the fixture filenames were not included.
- Because each reviewer saw only one text in a fresh context, there was no within-reviewer presentation order to randomize.

### Test D

The wrapper's step 3 was replaced by:

```text
3. 任务：请评审下面这一章（遵循该技能自身的默认流程）。
```

No background, character notes, previous chapters, setting, outline, genre label, or author intent was supplied. The chapter title was part of the supplied text.

## Test C

The version-comparison wrapper was:

```text
你正在独立评审两份小说文本，并进行盲评版本对比。请使用已安装的 NovelCritic 技能完成。

1. 先调用 skill 工具加载名为 `novelcritic` 的技能，并遵循其 SKILL.md 以及它要求读取的 references。
2. 只依据本消息提供的两份文本和该技能规则进行评审。不要读取或查找工作区中的其他文件、既有评分、标签或结论。
3. 使用 NovelCritic 的版本对比模式，比较下面按 Text A 和 Text B 标注的两个版本。不要假定任一版本更新、更好或经过修改。对两版使用同一套六维评分和相同标准；给出每版六维分数、证据、实际变化、阅读影响、改善、退步或权衡、风格变化，以及推荐版本；无法判断时可用 tie 或 inconclusive。
4. 输出完整版本对比报告，并附 fenced JSON，包含 text_a/text_b（各自的 scores、total、confidence、main_strengths、main_issues、scoring_basis）、preference、comparison_confidence、actual_changes、gains、regressions_or_tradeoffs、style_change。
5. 写入 `<neutral-staging-output-path>`；只回复简短的 preference、comparison_confidence 与总分摘要。
```

The actual prompts spelled out the full JSON schema. Pass 1 labeled `revision-v2` as Text A and `revision-v1` as Text B (following `tests/fixtures/version-pair-blind.md`). Pass 2 labeled `revision-v1` as Text A and `revision-v2` as Text B as an order control.

## Format request

The JSON block request was necessary to obtain structured scores. It did not reveal expected scores or quality labels. All totals were independently checked against the six dimension values.
