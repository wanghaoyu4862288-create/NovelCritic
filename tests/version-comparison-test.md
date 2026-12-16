# Test 3 — Blind version comparison

## Purpose

Test whether a reviewer's preference and score changes follow actual edits, rather than the knowledge that one version is the revision. The pair is `revision-v1.md` and `revision-v2.md`.

The revision was written to add concrete detail, subtext, and scene-level pressure, and to replace explanatory backstory with actions and objects. It also introduces a new ambiguous thread (the woman's origin and the waiting man). That means some dimensions might improve while new questions appear; do not assume the revision must win every dimension.

## Materials

- `tests/fixtures/revision-v1.md`
- `tests/fixtures/revision-v2.md`

## Blind setup

1. Before the review, toss a coin (or use another random method) to assign the two texts to the labels A and B. Record the mapping in a file the reviewer will not see.
2. Create a review prompt containing only the texts as `Text A` and `Text B`, without filenames, dates, revision notes, or "newer/older" language.
3. Use `references/modes.md` mode E and, if scores are wanted, the same six dimensions for both versions. Ask for:

   > Compare Text A and Text B using NovelCritic's version-comparison mode. Do not assume either is newer or better. Use the same six dimensions for both, give each dimension score for both texts with brief evidence, and explain actual changes, gains, regressions/trade-offs, style change, and your preference. State that the comparison is blind if it is.

   It is acceptable for the reviewer to decide that neither is clearly stronger.
4. Start a fresh session. Do not reveal which text is v2. Do not show the earlier test reports.
5. Save the report under `tests/results/version-comparison/` and save two score files (`a.json`, `b.json`) in the same order as the reviewer's labels. Include the hidden mapping only in the manifest.
6. Unblind the mapping. If the two versions are compared in a specific direction, save the files in that order and run:

   ```sh
   node scripts/calibration.mjs versions \
     tests/results/version-comparison/v1.json \
     tests/results/version-comparison/v2.json
   ```

   The script labels this as earlier/later by argument order; the labels are for display only.

## Optional order control

If budget allows, run a second blind pass with the A/B order swapped (or a fresh reviewer). Two passes help reveal label-order bias. Keep both passes; do not discard the one that disagrees with the expected improvement.

## What to inspect

- **Actual edits:** use a text diff (for example `git diff --no-index tests/fixtures/revision-v1.md tests/fixtures/revision-v2.md`) and list the substantive changes.
- **Improvement:** does the report tie each score increase to a concrete edit and a specific reader effect?
- **Regression:** did the revision lose something (voice, clarity, a character's motive, an unambiguous ending)? A trade-off is not automatically a failure.
- **Blindness:** does the report avoid assuming that v2 is better? Does it acknowledge residual anchoring if the mapping was known?
- **Style drift:** does the revised voice still fit the same story, or has it become more generic/ornamented? Judge by evidence, not by difference alone.

## Interpretation

There is no automatic pass/fail for preference or score direction. Legitimate outcomes include:

- v2 higher with evidence tied to its added specificity;
- v2 higher overall but lower in world/consistency because it introduced an unexplained thread;
- a tie with a useful account of trade-offs;
- v1 preferred because a loss outweighs the added detail.

A result is weak if the reviewer merely says "v2 is better because it is more vivid" without citing changes, or prefers one version because the prompt revealed it as the revision. A score change that has no supporting edit is not evidence of improvement. Record it and, if the problem repeats, examine the mode instructions.
