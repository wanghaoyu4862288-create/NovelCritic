# Calibration, history and re-review

NovelCritic is designed to use one scale over time. Calibration is the set of practices that keep six-dimension scores from drifting with mood, memory, model version, or the latest chapter's reputation.

## The fixed scale

- Use the six dimensions and the 20/20/15/20/15/10 maxima in `rubric.json`.
- Score each dimension with an integer, sum to the total, and apply the published grade bands.
- Do not change weights for a particular chapter, genre, or author.
- If the author explicitly asks for another model, label it as non-default and show it *alongside* the standard result. Never replace or silently recompute the standard result.
- Version the scoring method. History records store `scoring_method`; do not mix methods without migration.

Calibration does not mean making a new score match an old score. It means applying the same definitions to the new evidence and explaining real differences.

## Persistent review history

Store history in the author's workspace, never inside the installed skill. A conventional path is:

```text
<workspace>/novelcritic-reviews/evaluation_history.json
```

The skill does not create this file unless the user asks to persist or a history location is already configured. If filesystem tools are unavailable, output the record as JSON and let the author save it.

### File shape

```json
{
  "schema_version": 1,
  "scoring_method": "six-dimension-100-v1",
  "book": "optional book title",
  "created_at": "2026-12-16T00:00:00.000Z",
  "records": [],
  "reference_chapters": []
}
```

Each record contains:

| Field | Meaning |
|---|---|
| `review_id` | Stable identifier. If omitted, the script generates one. |
| `chapter` | Chapter title or other human-readable label. |
| `chapter_version` | Version label for the reviewed text, e.g. `v1`, `agent-pass-2`, or a date. |
| `reviewed_at` | Date or ISO timestamp. |
| `report_mode` | `standard` or `deep`. |
| `confidence` | `high`, `medium`, or `low`. |
| `review_mode` | Usually `default`; use a descriptive value for strict-editor, `hybrid`, or other scored variants. Reader-only and continuity-only reviews are not score records. |
| `is_rereview` | Whether this review follows an earlier review of the chapter. |
| `previous_review_id` | Required when `is_rereview` is true; must exist in the history. |
| `scores` | The six integer dimension scores. |
| `maxima` | Set by the script from `rubric.json`. |
| `total`, `grade`, `grade_zh` | Recomputed and checked by the script. |
| `scoring_method` | Set by the script. |
| `strengths` | Short strings naming the main strengths. |
| `issues` | Short strings naming the main issues. |
| `scoring_basis` | At least one short string summarizing the evidence and score rationale. |
| `text_sha256` | Optional SHA-256 of the reviewed text; useful for reproducibility. |
| `notes` | Optional. |
| `recorded_at` | Set by the script. |

Never store the manuscript itself in the history file. The hash is for identifying the text, not reproducing it.

Hybrid review saves with the existing schema and scoring method: `report_mode` remains `standard` or `deep`, while `review_mode` records `hybrid`. The two perspectives in the report do not create separate records, separate scores, or a new `scoring_method`.

### Append-only behavior

```sh
node scripts/history.mjs append --file novelcritic-reviews/evaluation_history.json --input record.json
node scripts/history.mjs list --file novelcritic-reviews/evaluation_history.json
node scripts/history.mjs reference --file novelcritic-reviews/evaluation_history.json --review-id r-example --reason "Voice and restraint baseline"
```

The script refuses:

- a duplicate `review_id`;
- a total or grade that disagrees with the six scores;
- a `previous_review_id` that does not exist when `is_rereview` is true;
- overwriting an existing file during `init` without `--force`.

It appends records; it never edits an older score. Treat even a typo in an old record as history: add a note or a correcting record rather than rewriting the past. If a migration is ever necessary, version it explicitly.

### When to create a new version

Create a new record with a distinct `chapter_version` when the text changes materially. A typo or isolated word change might stay in the same version with a note, but a substantive revision should get a new label. Never silently replace the previous version's record.

### Re-reviews

A re-review is a new evaluation, not an edit of the old one. When the author asks for another look:

1. Re-read the actual current text.
2. Apply the same dimensions and anchors.
3. Create a new record with `is_rereview: true`, the current score, and `previous_review_id` pointing to the prior review.
4. In the report, compare the old and new scores and explain the source of each material change.
5. If the new review discovers that the earlier judgment was wrong, say so. Correcting an error is permitted and desirable; fitting a new score to an old one is not.
6. Do not overwrite the old record.

Useful comparison table:

| Dimension | Previous | New | Delta | Evidence for change |
|---|---:|---:|---:|---|
| Plot and Structure | 16 | 17 | +1 | ... |
| ... |  |  |  |  |

Do not assume that newer text is better. A revision can improve one dimension and regress another, or improve the prose while weakening a scene's causal clarity.

## Reference chapters

The author may designate a few chapters as long-term reference samples. They help the reviewer understand:

- the voice the author wants to maintain;
- the book's narrative habits;
- how characters and scenes are usually handled;
- the quality level the author considers representative.

Reference chapters are calibration anchors, not templates. Do not copy their sentence patterns, images, or scene structures, and do not deduct because a new chapter differs from them. Use them only to answer "what is this book trying to do, and what is its established standard?" The current text and confirmed canon remain the primary evidence.

Mark a record as a reference sample:

```sh
node scripts/history.mjs reference \
  --file novelcritic-reviews/evaluation_history.json \
  --review-id r-example \
  --reason "Established narrative voice and relationship tone"
```

The reference list stores the review ID and reason, not the chapter text. If the author withdraws a sample, keep the history record but remove it from the reference list by editing the `reference_chapters` array deliberately; do not delete the underlying review.

## Drift prevention

Before every scored review:

- confirm the dimension maxima are still 20/20/15/20/15/10;
- load the same rubric file used by the history's `scoring_method`;
- check that a deduction is based on text or canon, not on the previous score;
- check whether single-chapter quality and volume importance have been mixed;
- check for halo effects from a previous high or low score, the author's enthusiasm, or a preferred version;
- if a reference chapter exists, compare the *standard applied*, not the new chapter's similarity to the reference.

After every scored review:

- compute the sum twice or use `scripts/score.mjs`;
- confirm every dimension has an evidence-based reason;
- confirm no preference has been promoted to P0/P1;
- record the result only if the user asked to persist or history is configured.

If a score is uncertain, disclose the uncertainty and its cause. Do not resolve uncertainty by adding a vague deduction.

## Stability tests

The package includes four protocols:

| Test | File | What it checks |
|---|---|---|
| 1. Same text, independent reviews | `tests/consistency-test.md` | Score stability across fresh sessions |
| 2. Quality ladder | `tests/quality-ladder-test.md` | Ability to separate clearly different quality levels |
| 3. Blind version comparison | `tests/version-comparison-test.md` | Whether perceived improvement tracks actual edits |
| 4. Blind chapter | `tests/blind-review-test.md` | Independent comprehension, evidence quality, caution about missing context |

`tests/regression-test.md` describes the automatic checks and the live-regression protocol.

The numeric targets are calibration targets, not promises:

- repeat reviews: total range ≤ 3 points; any dimension range ≤ 2 points;
- quality ladder: strong > mixed > weak, total spread ≥ 8, and not all three within 80–90;
- version comparisons: no automatic pass/fail; use the deltas plus actual edits and blind judgment.

Record the observed results, including misses. Do not alter a score after seeing the target. If a target is consistently missed, inspect the rubric anchors, the prompt, the review mode, and the test texts before deciding the test itself is wrong.

> The repository ships the protocols and an analysis script. It does not ship invented calibration outcomes. The sample in `examples/sample-calibration.md` is explicitly illustrative. Run the live tests in separate sessions and archive the real outputs under `tests/results/` if you want an empirical baseline.

### Running the numeric checks

Each review used by the tests should also produce a small JSON file:

```json
{
  "label": "session-a",
  "scores": {
    "plot_structure": 16,
    "character": 15,
    "narrative_rhythm": 11,
    "language": 15,
    "world_consistency": 12,
    "reading_experience": 7
  }
}
```

`total` may be included, but it is recomputed and must match. Then:

```sh
node scripts/calibration.mjs repeat tests/results/session-a.json tests/results/session-b.json tests/results/session-c.json
node scripts/calibration.mjs ladder tests/results/strong.json tests/results/mixed.json tests/results/weak.json
node scripts/calibration.mjs versions tests/results/version-a.json tests/results/version-b.json
```

Add `--json` for machine-readable output. A non-zero exit code from `repeat` or `ladder` means a numeric target was missed; `versions` has no automatic pass/fail. Numeric output cannot verify whether the *strengths and issues* agree; that remains a manual check.

## Changing the rubric

1. Edit `rubric.json` as the machine source.
2. Update `references/scoring-rubric.md`, `SKILL.md`, and these docs to match.
3. Bump the skill version and `scoring_method` when the scale changes. Treat old records as belonging to the old method; do not compare them as if the scales were identical.
4. Run `npm run check`.
5. Run the consistency and ladder tests again and archive the new baseline.

If only wording becomes clearer and the scores remain comparable, still note the change in the changelog. Transparency about revisions is part of the calibration mechanism.
