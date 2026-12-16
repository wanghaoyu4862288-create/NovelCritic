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
   - optional scripts import only Node built-ins and local modules;
   - the eval manifest is present with at least four cases.
2. `npm test` — `tests/unit.test.mjs`:
   - grade boundaries and dimension bands;
   - score validation (missing, extra, non-integer, out-of-range);
   - total equals the sum, no silent reweighting;
   - history is append-only; duplicate IDs and mismatched totals are rejected;
   - re-review links require an existing previous record;
   - reference-chapter marking does not change old scores;
   - calibration repeat/ladder/version computations;
   - package validation passes.

CI runs the same commands on Node 20, 22, and 24.

## What automatic tests cannot verify

The unit tests verify mechanics. They cannot verify:

- whether actual reviews use evidence well;
- whether score levels match the rubric's intent;
- whether strengths and issues remain stable across sessions;
- whether a reviewer avoids rewriting the manuscript.

Those require the live protocols in this directory. A passing `npm run check` is necessary but not sufficient.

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
