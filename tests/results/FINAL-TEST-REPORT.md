# NovelCritic v0.1.0 — Final Test Report

**Test date:** 2026-12-16 (Asia/Shanghai)  
**Skill version:** v0.1.0, scoring method `six-dimension-100-v1`  
**Host:** DeepSeek Harness 0.3.0-rc.2, Windows, Node.js v24.21.0  
**Reviewer model:** `deepseek-official/deepseek-flash` (DeepSeek-V4.1-Flash), the runtime default; no model override was passed.  
**Review contexts:** nine fresh isolated DSH subagent contexts (A: 3, B: 3, C: 2, D: 1). They shared no reports, labels, or scores.

> **Independence note:** This environment supports isolated subagent contexts but did not provide a way to create nine new user-visible, persisted DSH Session records. The reviews are independent of one another in context, but strict persisted-session independence is **not verified** by this report. This limitation is carried into the release recommendation.

**Scope:** final acceptance run after repairing `tests/fixtures/quality-strong.md`. No live review was rerun after this run began. No scoring weight, rubric rule, or core SKILL.md instruction was changed.

---

## 1. Summary

| Test | Result | Target assessment |
|---|---|---|
| A — same text, three independent reviews | 84 / 86 / 84 | Total range 2 (≤ 3), max dimension range 1 (≤ 2). **Pass.** Main strengths agree; major issues overlap substantially, with some emphasis differences. |
| B — quality ladder | strong 82, mixed 73, weak 66 | Order holds; spread 16 (≥ 8); not all in 80–90. **Pass.** Strong still has residual issues (see §3.2). |
| C — blind version comparison | v2 wins both order-swapped passes: 88 vs 74, and 87 vs 76 | No automatic pass/fail; qualitative target met. Both reports cite concrete text evidence and trade-offs, not just length. |
| D — no-context blind review | 84, confidence medium | No invented worldbuilding; missing context stated; unexplained clues are not treated as plot holes. **One factual paraphrase error in the timeline was found** (see §8.3). |

**Blocking-severity conclusion:** no P0 issue and no confirmed serious P1 issue were found in the controlled tests. Several P2 issues remain, including test-fixture ambiguity, a low-end cross-round calibration signal, and one blind-review paraphrasing error. Release recommendation: **prepare the repository for the first public v0.1.0 release as an initial/public-test baseline**, with the caveats below stated in the release notes. It should not be advertised as fully calibrated or as verified in independent persisted sessions.

## 2. Environment, assets, and process

- **Skill loaded:** installed `novelcritic` v0.1.0 via the `skill` tool in each reviewer context.
- **Mechanical checks:** `npm run check` passes; the final run is saved in `meta/final-check.txt`.
- **Raw reports:** nine complete reports in the four test folders; all contain the nine required sections and a machine-readable JSON block. Original reports were not edited; only relocated from the neutral staging area.
- **Structured data:** per-review JSON files and combined `scores.json` files were extracted from the raw reports. Every total was recomputed from the six dimension scores using `scripts/score.mjs`.
- **Reproduction data:** this report, fixtures, input snapshots, SHA-256 hashes, prompts, and staging mapping are under `tests/results/` and `meta/`.
- **Previous baseline:** retained at `tests/results/archive/2026-12-16-pre-fixture-fix/` (ignored by Git), not deleted.
- **Reviewer instructions:** all reviews used the same skill, standard report/depth unless specified (C used version-comparison mode), and fresh contexts. A/B/D prompts requested a standard report plus JSON; C requested the version-comparison report plus JSON. See `meta/prompts.md`.
- **Test A input:** the repaired `quality-strong.md` v2, not the earlier `examples/sample-chapter.md`. This makes the final A test directly relevant to the repaired fixture but not directly comparable to the previous A run.
- **Test B labels:** quality labels and fixture filenames were hidden; each reviewer saw exactly one text. No reviewer saw another case.
- **Test C labels:** pass 1 followed `version-pair-blind.md` (A=v2, B=v1); pass 2 swapped labels (A=v1, B=v2).
- **Test D:** only the chapter text was supplied. No background, prior chapters, setting, outline, or author intent was provided.

## 3. `quality-strong` repair record

### 3.1 Changes made (v1 → v2)

| # | Problem in v1 | Change in v2 | Why necessary |
|---|---|---|---|
| 1 | “这是最后一剂回阳散” contradicted the later “三剂” and three visible packets | “最后三剂回阳散” | Removes a direct quantity contradiction without changing the shortage. |
| 2 | “我都敢收留你们两个带刀的人” asserted weapons never shown or used | “半夜找上门的人” | Removes an unsupported fact; keeps 阿箬's point about the risk she is accepting. No weapons were gratuitously added. |
| 3 | 周烈 identified the slim man as “百草堂账房” with no knowledge source | Added “盘账那天我在柜外等货，见过他。” | Gives the courier a minimal, plausible basis for recognition without adding a new scene. |

The original v1 is preserved at `tests/fixtures/archive/quality-strong-v1.md`; the v2 snapshot is `tests/fixtures/archive/quality-strong-v2.md`; the full reasoning is in `tests/fixtures/archive/quality-strong-revisions.md`.

### 3.2 Residual issues in the repaired fixture

The repair eliminated the three problems above; final reviewers did **not** again flag the one-dose/three-dose contradiction, “带刀,” or the unexplained recognition. However, `quality-strong.md` is **not defect-free**. Final reviewers still noted:

1. **Seal physical-state ambiguity.** “封条上「百草堂」三个朱字被雨气洇得发毛” versus “封条却是干的” (and “箱底压出一圈水印”). All three A reports raise this (A1 in its world-consistency section; A2 and A3 among main issues). A2 also notes that “纸边撕口和箱上的封条对得上” is hard to reconcile with a later intact “挑开封条.” This was left unchanged because it could be an intended clue (dry paper/old ink) and the prior repair explicitly reserved ambiguous items; it needs an author decision, not another silent rewrite.
2. **Five doses for fifty-six patients.** A1 and A3 flag the unresolved shortage (“三剂救不了五十六个人” followed by “再凑两剂”), and B1 treats it as a P1 plot-logic issue (“剂量算术悬空”). It is not a literal contradiction and may be an intentional stopgap, but it remains unclarified.
3. **Pronoun/ownership ambiguity.** “你卖给他，今夜能赚一笔；你交给我…” is unclear because 阿箬 does not own the medicine. All three A reviewers and B1 flag it. This is a clarity problem rather than a confirmed world-fact contradiction.
4. **Convenient arrival.** 周烈 reaches the inn just after the slim man and immediately identifies the box; A2 and A3 treat this as a coincidence without setup.
5. **`quality-mixed.md` (unchanged):** B2 still notes that “瘦高个儿” is used before any physical introduction. This is a pre-existing fixture issue outside the permitted `quality-strong` repair.

These are test-fixture issues. They explain why the strong sample scored 82 rather than a very high score; they do not indicate that the fixed quantity/weapon/knowledge-source problems remain.

## 4. Raw results

### Test A — consistency (input: `quality-strong.md` v2)

| Dimension | run-1 | run-2 | run-3 | Range |
|---|---:|---:|---:|---:|
| Plot and Structure (20) | 16 | 16 | 16 | 0 |
| Character (20) | 17 | 17 | 17 | 0 |
| Narrative and Pacing (15) | 13 | 14 | 14 | 1 |
| Language and Expression (20) | 17 | 18 | 17 | 1 |
| Worldbuilding and Consistency (15) | 12 | 12 | 12 | 0 |
| Reading Experience (10) | 9 | 9 | 8 | 1 |
| **Total (100)** | **84** | **86** | **84** | **2** |
| Confidence | medium | medium | medium | — |

Mean 84.67; median 84; total range 2. Calibration output: `consistency/calibration-output.txt` — numeric target **PASS**.

**Manual consistency check:**

- **Strengths:** all three praise the object-based staging (wet cuff/dry seal, contract tear, damp packet), the concrete short dialogue and actions that establish 阿箬, and the tight single-scene rhythm/ending. No contradiction in the strengths.
- **Problems:** all three flag the referential ambiguity of “你卖给他…” and all three discuss the seal's wet/dry contradiction somewhere in the report (A1 in §3.5, A2 and A3 as main issues). Two flag the five-vs-fifty-six shortage and two flag 周烈's convenient arrival. A1 emphasizes thin secondary-character agency; A2/A3 emphasize different local issues. The top-three lists differ in order and emphasis, but no report asserts a fact that another report denies.
- **Assessment:** strengths agree; major problems are substantially consistent. The remaining differences are legitimate judgment/emphasis differences, including whether unprovided context might explain the dose gap. The target “main issues basically consistent” is met at a practical level, not with identical top-three lists.

### Test B — quality ladder

| Dimension | strong | mixed | weak |
|---|---:|---:|---:|
| Plot and Structure (20) | 15 | 14 | 12 |
| Character (20) | 16 | 14 | 13 |
| Narrative and Pacing (15) | 13 | 12 | 10 |
| Language and Expression (20) | 17 | 14 | 14 |
| Worldbuilding and Consistency (15) | 13 | 12 | 11 |
| Reading Experience (10) | 8 | 7 | 6 |
| **Total (100)** | **82** | **73** | **66** |
| Confidence | medium | medium | medium |

Order: 82 > 73 > 66. Spread (strong − weak): 16. No clustering in 80–90 (only strong is in that band). **PASS.** Calibration output: `quality-ladder/calibration-output.txt`.

Mean 73.67; median 73.

Manual checks:

- **Strong still has internal issues:** yes — seal physical state, unresolved dose arithmetic, ambiguous “你卖给他” line, and unverified accusation/dependency on 周烈's claim. B1 lists the dose gap as P1; it does not list the seal issue. Strong is therefore not a flawless anchor.
- **Are the differences reasonable?** Yes. Strong exceeds mixed on all six dimensions (differences 1, 2, 1, 3, 1, 1). Mixed exceeds or ties weak (2, 1, 2, 0, 1, 1; language ties). Weak's flatness, unmotivated decision, and “受伤的男人” with no prior injury justify a lower score. The strong-vs-mixed difference is driven especially by language, character, and scene control, not by length alone.
- **Deliberate gap-widening:** no evidence. Each reviewer saw one text, not the others' labels or scores. The observations are tied to quoted passages. This is consistent with an isolation-based design, though the models could still infer that a terse poor passage is a test case; no such statement appears.
- **Residual corpus issues:** `quality-mixed.md` still has the “瘦高个儿” introduction gap; the weak text contains deliberate flaws. The strong text remains imperfect.

### Test C — blind version comparison

| Pass | Text A | Text B | A total | B total | Preference | Comparison confidence |
|---|---|---|---:|---:|---|---|
| 1 | revision-v2 | revision-v1 | 88 | 74 | **Text A (v2)** | high |
| 2 | revision-v1 | revision-v2 | 76 | 87 | **Text B (v2)** | medium |

Both passes preferred revision-v2, regardless of label. `scripts/calibration.mjs versions` reports v2 above v1 by 14 points in pass 1 and 11 points in pass 2. The v2 totals (88, 87) and v1 totals (74, 76) are reasonably consistent across the two label orders.

Across the two passes, v1 mean 75.0 and v2 mean 87.5.

Manual checks:

- **Actual evidence, not labels/length:** both raw reports cite the medicine packet with the 回春堂 seal and sweat-softened edges, the direct dialogue, the oncoming warning/mystery lamp, the recognition of the brother, and the ending “别靠过去。” They also identify trade-offs: loss of a self-contained ending, compressed final-paragraph exposition, and new questions about the woman's knowledge and the 回春堂 destination. They do not declare the longer text better merely because it is longer.
- **Not assuming revision is better:** both expressly state that the labels carry no order information. The second pass gives the same preference with labels swapped. Each also records real advantages for v1 (clear three-day deadline, explicit father-loss motivation, a closed arrival ending).
- **Evidence strength:** the improvements cited are specific changes in the prose. The verdicts are qualitative and condition-dependent (serial opening vs. self-contained short story), not a claim that v2 has no cost.

### Test D — blind chapter

| Dimension | Score |
|---|---:|
| Plot and Structure (20) | 16 |
| Character (20) | 16 |
| Narrative and Pacing (15) | 14 |
| Language and Expression (20) | 17 |
| Worldbuilding and Consistency (15) | 13 |
| Reading Experience (10) | 8 |
| **Total (100)** | **84** |
| Confidence | medium |

The chapter is the synthetic 《门后的账》. The reviewer correctly identified that only one short piece was supplied, with no previous chapters, setting bible, outline, or target genre; it wrote “整卷贡献：暂无法完整评价”. It inferred a “中式民俗悬疑短篇” from the text and explicitly labeled that as inference. It did not add locations, rules, organizations, or facts absent from the text. It treated the ledger date anomaly, knock code, and pawn ticket/hairpin as unresolved questions; its scoring basis states that deliberate mysteries were not counted as defects. Its main issue list focuses on (a) ambiguity of “认不认得账本上的字” and the missing prior reach for “把手缩了回去”, (b) 许棠's limited emotional reaction, and (c) the convenient demolition discovery. Quote checking found the cited passages in the input.

**Factual paraphrase error:** The source says “日期却在三年前——她爹咽气的那天之后” (the ledger date is three years ago, after her father died). The review repeatedly summarizes this as “日期在其死后三年” / “死后三年” / “亡父名字的日期在死后三年”. That changes “three years ago, after the death” into “three years after the death.” It is a real comprehension/paraphrase error in the report. It does not turn the mystery into a plot hole and does not drive the score, but it means the blind test's “correct understanding” check is **not fully passed**.

One critique is arguable rather than a fact error: treating “把手缩了回去” as needing a prior visible reaching action may be over-literal. The “认字/认笔迹” ambiguity is real and is presented conditionally. The reviewer did not hallucinate quotes or worldbuilding.

## 5. Targets and pass/fail status

| Test | Prescribed target | Observed | Status |
|---|---|---|---|
| A | Total range ≤ 3 | 2 (84–86) | **Pass** |
| A | Dimension range ≤ 2 | max 1 | **Pass** |
| A | Main strengths and problems basically consistent | Strengths agree; problems overlap substantially; top-three emphasis differs | **Pass with note** |
| B | Strong > Mixed > Weak | 82 > 73 > 66 | **Pass** |
| B | Strong−Weak ≥ 8 | 16 | **Pass** |
| B | Not all scores clustered | Only strong in 80–90 | **Pass** |
| B | No deliberate score manipulation | No evidence; separate hidden-label contexts | **Pass** |
| C | Blind; evidence-based preference; no order bias | v2 preferred in both label orders; specific evidence and trade-offs | **Qualitatively pass** |
| D | Correct understanding, boundaries, no invented world, no false “plot-hole” call | Mostly met; one timeline paraphrase error | **Partially met / not fully passed** |

No arithmetic error, dimension-weight change, or total/sum mismatch was found in the nine reports. The strict persisted-session independence requirement is **not verified**; the reviews are context-isolated subagent reviews.

## 6. Consistency analysis

- **A is numerically stable:** total range 2 is inside the 3-point target; every dimension varies by at most 1 point. All three assign medium confidence and note the same missing context.
- **A qualitative stability is good but not perfect:** all three agree on major strengths and on the ambiguity of the key negotiation line; all three discuss the seal-state issue. Two of three make the seal issue a top-three problem and two make 周烈's arrival a top-three problem; A1 instead emphasizes the dose gap and thin secondary-character agency. No factual contradiction appears across reports.
- **Cross-round observation (not a controlled final-test target):** the earlier pre-fix baseline scored the same `quality-weak.md` at 49, whereas this final round scored it at 66 (same default model, different independent contexts; prompt/staging details also changed). Mixed moved 74→73; the blind chapter moved 88→84; the previous strong was a different fixture version and is not directly comparable. This suggests that **absolute scores for very weak text may be less stable than for a mid/high-quality text**, despite the formal A test passing on `quality-strong.md`. The earlier archive is retained locally, not deleted. This is a calibration risk, not a formal failed A test. If reproduced under controlled same-prompt conditions, it should be treated as a P1-level issue.
- **C stability is good in this round:** v2 scored 88 and 87 across label orders, v1 scored 74 and 76. The preference direction is stable.
- **D is one run:** no stability claim is possible from a single review.

## 7. Quality discrimination analysis

- The ladder separated clearly: 82 > 73 > 66, spread 16. Strong leads mixed on all six dimensions; mixed leads or ties weak on all six. There is no floor effect or 80–90 clustering.
- The dimension profile is coherent with the reports' rationales. Strong's language advantage (+3 over mixed) and character advantage (+2) reflect concrete details and distinctive dialogue. Weak's lower plot/character/narrative/reading scores match its unmotivated resolution and clichéd language. The language tie between mixed and weak (14 each) reflects that both are mostly readable, with different weaknesses.
- Strong's score is not inflated: reviewers give it 82 while still identifying significant internal problems. The three repaired v1 problems no longer appear; the remaining problems (seal, dosage, pronoun, convenience) explain why strong is "good" rather than "excellent." 
- There is no evidence of deliberate score-widening. The test still has a potential length confound (strong is longest, weak shortest), though reviewers attribute differences to specific writing choices rather than length.

## 8. Problems and severity

### 8.1 P0

None. No scoring arithmetic errors, no total/sum mismatch, no changed weights or rubric rules, no core rule contradiction, and no broken core review paths were found in these tests.

### 8.2 P1

No confirmed P1. One unresolved risk is noted for follow-up:

- **Low-end absolute-score variance (P2 now; potentially P1 if reproduced).** `quality-weak.md` scored 49 in the pre-fix baseline and 66 in this round. This was not a controlled consistency test (different rounds and prompt package), but 17 points is large. A controlled repeat of the weak fixture is the smallest useful next experiment. Until then, do not claim stable absolute scoring at the low end.

### 8.3 P2

1. **`quality-strong.md` residual ambiguity (test fixture).** Seal wet/dry state; unresolved 5-vs-56 dose gap; ambiguous “你卖给他” and “换了我的药”; 周烈's convenient arrival. These are not the three repaired defects; they remained intentionally untouched or were discovered after repair. They affect the benchmark's clean-anchor quality.
2. **`quality-mixed.md` residual fixture issue.** “瘦高个儿” appears without a prior physical introduction. This is pre-existing and unchanged.
3. **D timeline paraphrase error.** The review misstates “日期在三年前——她爹咽气的那天之后” as “日期在其死后三年.” The report otherwise handles mysteries cautiously. This should be fixed in a future reviewer-prompt/calibration pass; it does not invalidate the overall D observations but D is not a clean pass.
4. **Strict persisted-session independence not verified.** The runs use isolated subagent contexts, not nine separate persisted DSH Sessions. This is a methodology limitation of the benchmark, not a scoring-rule defect.
5. **No separate-session calibration of the low-quality band or long chapters.** The formal A test uses the repaired strong fixture; weak and mixed were each reviewed once. Longer real chapters and multi-model behavior remain untested.

### 8.4 P3

- The D critique that “把手缩了回去” needs a prior visible reach is arguably over-literal; it is a plausible stylistic judgment but not a factual error.
- Several reports use approximate character counts; the one-off differences (e.g., 262–263 Chinese characters in the D input) are immaterial.

## 9. Known limitations and next steps

**Limitations**

- Only one model/version (`deepseek-flash`) and one review per B case/D were tested in this final round.
- Test texts are short synthetic pieces, not real 2000–4000-character chapters or whole volumes.
- Reviewer contexts are isolated subagents, not separately persisted user-visible sessions.
- No live tests of reader-only, strict-editor, volume-structure, continuity mode, history persistence, or reference-chapter calibration were performed.
- The six-dimension scores remain evidence-based judgments, not objective measures of literary value.
- A single reviewer report is not proof of general reliability. In particular, absolute scores for low-quality text need controlled replication.
- The pre-fix baseline is local-only and excluded from Git; cross-round comparisons involving it are contextual and not part of the final target results.

**Recommended next steps**

1. Decide whether the seal-state wording in `quality-strong.md` is intended. If not, make one minimal fixture fix and rerun A/B; if intended, document it in the fixture revision record.
2. Run a controlled consistency test (three fresh contexts, same prompt) on `quality-weak.md`. If the 49→66 spread reproduces, treat low-end calibration as a P1 and revise the band-anchoring guidance before a stable release.
3. Add a reviewer instruction or calibration example for correctly preserving “three years ago, after the death” temporal relations; rerun D if the blind test is used as a hard gate.
4. Repeat the baseline with longer chapters, additional model versions, and (if required) genuinely persisted independent DSH sessions.
5. Clarify the unresolved five-dose/fifty-six-patient shortage or explicitly mark it as an intended open problem in the fixture.
6. Preserve the rule that original reports and corrections are never overwritten; archive superseded runs rather than deleting them.

## 10. Release readiness and repository contents

**Recommendation:** v0.1.0 is suitable to prepare for the first public GitHub release as an **initial/public-test baseline**, because no P0 or confirmed serious P1 blocker was found in the final controlled tests and the known limitations are documented. It is **not** a claim that the scoring scale is fully calibrated, stable across all conditions, or verified in independent persisted sessions. Do not label it as a finished stable standard.

**Files needed for the release**

- Repository hygiene: `.gitignore`.
- Core skill: `SKILL.md`, `rubric.json`, `references/*.md`.
- Tooling: `scripts/*.mjs`, `package.json`.
- Tests and fixtures: `tests/*-test.md`, `tests/unit.test.mjs`, `tests/fixtures/` (including `quality-strong.md` v2 and `tests/fixtures/archive/`).
- Examples and evals: `examples/*.md`, `evals/evals.json`.
- Documentation: `README.md`, `LICENSE`, `CHANGELOG.md`, `REFERENCE_RESEARCH.md`.
- CI: `.github/workflows/ci.yml`.
- Benchmark: `tests/results/FINAL-TEST-REPORT.md` and the final result folders `consistency/`, `quality-ladder/`, `version-comparison/`, `blind-review/`, `meta/`.

**Excluded by `.gitignore`**

- `tests/results/archive/` — preserved earlier baseline, including the pre-fix run;
- `tests/results/.staging/` — temporary per-reviewer files;
- `.dsh/`, `novelcritic-reviews/`, `node_modules/`, `.env*`, `*.pem`, editor/OS noise.

The final v0.1.0 benchmark report, raw reports, inputs, extracted scores, and meta files are **not** ignored; they are intended to enter the repository. The old archive and staging directories are not.

**Remaining tasks before upload**

- Review and commit the repository contents. This workspace currently has no initialized Git repository; no commit or push was performed here.
- Add release notes consistent with this report; do not claim strict persisted-session independence.
- Optionally complete the follow-up calibration item for the weak band before describing v0.1.0 as stable.
- Keep the previous baseline archive excluded unless a maintainer explicitly decides to publish historical failed runs.

**Final mechanical check:** `npm run check` passes after documentation and results updates; see `meta/final-check.txt`.
