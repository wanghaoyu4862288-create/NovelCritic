# Test 2 — Quality ladder

## Purpose

Check whether NovelCritic can separate clearly different levels of execution, rather than placing every text in the 80–90 band. The texts share one premise; the difference is in how they are written.

## Target

For the three fixture texts, processed in the expected order strong → mixed → weak:

- the total scores must be strictly ordered: **strong > mixed > weak**;
- the strongest-to-weakest spread must be **at least 8 points**;
- the three totals must **not all** fall within 80–90;
- the rationales must point to actual differences in execution.

The absolute scores are not prescribed. A strong text does not have to exceed 90, and a weak text does not have to fall below 60. This test asks whether the scale discriminates, not whether it matches a hidden grade.

## Materials

- `tests/fixtures/quality-strong.md`
- `tests/fixtures/quality-mixed.md`
- `tests/fixtures/quality-weak.md`

All three describe a rainy-night inn and a disputed medicine box. Do not reveal the filenames or the strong/mixed/weak labels.

## Procedure

1. For each text, start a fresh session with the same model, skill version, mode, and report depth. Use the default scored review and the standard report.
2. Put only the text (with its title, but without the fixture filename) in the prompt. Use the same instruction for all three, for example:

   > Please review the following chapter using NovelCritic. Use the default scored review and the standard report. State any limits of the material. At the end, include a fenced JSON block with the six dimension scores.

3. Save each completed review and score JSON under `tests/results/quality-ladder/`. Do not reveal the expected order to the reviewer, and do not reuse one session to score all three (that invites anchoring).
4. After all three are finished, unblind the mapping to the strong/mixed/weak labels.
5. Run:

   ```sh
   node scripts/calibration.mjs ladder \
     tests/results/quality-ladder/strong.json \
     tests/results/quality-ladder/mixed.json \
     tests/results/quality-ladder/weak.json
   ```

   Add `--json` for a machine-readable record. The arguments must be in strong/mixed/weak order.

## Manual checks

- Do the rationales identify the intended craft differences: specificity and subtext in the strong text, flat summary in the mixed text, clichés and unmotivated resolution in the weak text?
- Did the reviewer penalise the weak text for clichés, telling, and unearned resolution with quoted evidence, or only assert "it is worse"?
- Did the reviewer reward the strong text for concrete detail and scene-level choices, without inventing strengths?
- Did length drive the result? The strong text is longer; the review must explain quality, not length.

## Interpreting a miss

- **All three in 80–90 or spread < 8:** central tendency or insufficient discrimination. Check whether the reviewer is avoiding low scores to be kind, and whether the rubric's band anchors distinguish "competent" from "weak."
- **Order reversed or tied:** check for a protocol error (wrong labeling, reused session, different mode) first. Then compare the reviews' evidence. If the reviewer preferred the mixed or weak text, record the reasoning; do not force the expected order.
- **Correct order but all scores inflated:** the ranking works; the absolute level is a separate calibration issue. Record it, inspect anchor use, and decide whether a scale adjustment is needed.

Do not retry until the reviewed score matches an expectation. The target is a property of the test design, not a mandate to produce predetermined scores.
