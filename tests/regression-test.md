# Regression and maintenance checks

## Automatic checks

Run from the project root:

```sh
npm run check
```

This runs:

1. `npm run validate` — `scripts/validate-skill.mjs`:
   - required files exist and are non-empty;
   - `SKILL.md` frontmatter has valid name, description, license, compatibility;
   - `SKILL.md` is within the recommended size and its referenced files exist;
   - dimension tables in `SKILL.md` and `references/scoring-rubric.md` match `rubric.json`;
   - the dimension maxima sum to 100;
   - sample reports have all nine required sections;
   - JSON files parse;
   - optional scripts import only declared dependencies/local modules (the quotation checker uses pinned `micromark` and `parse5`; other runtime scripts use Node built-ins);
   - the eval manifest is present with at least four cases.
2. `npm test` — `tests/unit.test.mjs`:
   - grade boundaries and dimension bands;
   - score validation (missing, extra, non-integer, out-of-range);
   - total equals the sum, no silent reweighting;
   - history is append-only; duplicate IDs and mismatched totals are rejected;
   - re-review links require an existing previous record;
   - reference-chapter marking does not change old scores;
   - non-string notes are rejected without changing existing history; hybrid records use the existing scoring schema;
   - calibration repeat/ladder/version computations;
   - calibration analyses validate result-shaped objects as well as files, so forged totals cannot pass;
   - CLI tools reject empty input, malformed JSON, unknown options, and stray arguments with controlled errors;
   - all five original specialized modes, both report depths, and the nine top-level section headings remain documented;
   - the hybrid review contract keeps one score set and adds only the labeled editor/reader subsection, with no forced disagreement and an honest in-process reader boundary;
   - empty or only partially read text has a fail-closed handling rule;
   - the installer produces a self-contained current-version copy without `AGENTS.md`, `.dsh`, or benchmark files, keeping only `tests/results/README.md` from results;
   - package validation passes.

CI runs the same commands on Node 20, 22, and 24.

## What automatic tests cannot verify

The unit tests verify mechanics. They cannot verify:

- whether actual reviews use evidence well;
- whether score levels match the rubric's intent;
- whether strengths and issues remain stable across sessions;
- whether a reviewer avoids rewriting the manuscript;
- whether a hybrid reviewer keeps the editor and reader judgments genuinely separate, applies the reader's in-process knowledge boundary, and preserves a real disagreement instead of manufacturing or averaging one.

Those require the live protocols in this directory. A passing `npm run check` is necessary but not sufficient.

## Hybrid review regression (manual / live)

After changing the hybrid guidance, run a fresh reviewer context on a supplied chapter twice: once with the standard report and once with the deep report. Check the report, not a desired score:

1. All nine top-level sections remain present and in order; the standard report uses subsection `3.7` and the deep report uses `3.9` for the dual perspective; no new top-level section appears.
2. `编辑视角评价`, `读者视角评价`, and `视角一致或分歧说明` are all present. The editor block covers craft diagnosis and revision opportunities; the reader block covers comprehension, memory burden, transitions, questions while reading, and emotional experience.
3. Both perspectives use one reader assumption and one set of six scores. The total remains the arithmetic sum of those scores; the perspectives add no second total and do not silently reweight anything.
4. The reader block separates what the text has made available at that reading point from what the reviewer knows from supplied later material. If later material was supplied, the reviewer says so rather than pretending to be ignorant.
5. Agreement is stated without padding. If there is disagreement, both judgments remain with the same evidence/location and an explanation; the reviewer neither forces a difference nor averages it away.
6. A reader-perspective confusion is not automatically declared a P0/P1 or used to change a score; deliberate ambiguity and unprovided prior context are not automatically defects.
7. A saved record, if requested, still uses `report_mode: standard|deep` and `review_mode: hybrid` with `scoring_method: six-dimension-100-v1`. No manuscript text is stored.
8. Mode-isolation check (separate fresh contexts): a default standard review and a strict-editor standard review both keep `3.1`–`3.6` without a `3.7`/`3.9` dual-perspective subsection or hybrid labels. Reader-only and continuity reports contain no dimension scores, total, or grade.

This live check is qualitative. The mechanical suite verifies the documented contract and history compatibility, not the model's actual adherence; do not fabricate a pass for the live check.

## Live regression after changing the rubric or skill

When you change scoring anchors, workflow instructions, or the model used for testing:

1. Bump the skill/rubric version and update `CHANGELOG.md`.
2. If the scoring method changed, mark a new `scoring_method`; never compare records across methods as if they were the same scale.
3. Rerun the consistency and quality-ladder tests with the new version. Keep the previous results and dates.
4. Compare the observed range, ordering, and rationales. If a target now fails, investigate the change; do not edit old results.
5. Archive the new run under `tests/results/`. Record protocol deviations (different model, shorter prompt, different mode).

Useful questions:

- Did the new version make scores systematically higher or lower?
- Did one dimension become less stable? Example: character scores now range 4 points while the total remains stable.
- Did the stronger/weaker texts still separate?
- Did the reports get more verbose without adding evidence?
- Did the reviewer start treating unexplained clues as errors?

## Live regression after changing a fixture

Fixtures are versioned test inputs. If you must change one:

1. Do not silently update an old fixture used for a recorded baseline. Add a new file or version and record the change.
2. Recompute the text hash if you store one.
3. Rerun the relevant tests with untouched sessions.
4. Update the fixture README and any expected-difference notes.

## Version control discipline

- Do not commit `tests/results/` outputs by default; the folder is ignored except for its README. Keep personal baselines local unless you intentionally publish an anonymized report.
- Never edit a previous result to make a target pass.
- Do not make a reviewer retry until it produces an expected score. Retry only after changing a real protocol element (rubric, prompt, mode, material), and record why.
- Treat the consistency target as a property to observe, not a number to optimize by peeking at answers.
