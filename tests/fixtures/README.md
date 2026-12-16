# Test fixtures

All fixtures are synthetic texts written for this repository and released under the project's MIT license. None is a real author's manuscript. They exist to support the review-stability tests; do not use them as style examples or as evidence that a particular way of writing is "correct."

## Files

| File | Role |
|---|---|
| `quality-strong.md` | Stronger execution of a rainy-night inn scene. |
| `quality-mixed.md` | Functional but flatter treatment of the same premise. |
| `quality-weak.md` | Weak treatment with clichés, telling, and an unmotivated resolution. |
| `revision-v1.md` | Earlier draft of a ferry scene. |
| `revision-v2.md` | Revised draft with concrete details and a new complication. |
| `version-pair-blind.md` | The same two versions relabeled Text A / Text B for a blind comparison. Text A is v2; Text B is v1. |
| `blind-chapter.md` | A short chapter with no surrounding context. |
| `continuity-canon.md` | Test world rules and character facts for a continuity test. |
| `continuity-chapter.md` | A chapter that conflicts with the test canon in some places and leaves other elements open. |

The "strong / mixed / weak" names are test expectations, not ground truth and not labels to show a reviewer. The text is what the reviewer must judge.

## Revision history

`quality-strong.md` was revised to v2 on 2026-12-16 to fix three internal factual problems (medicine quantity, unexplained recognition of the account keeper, unsupported “armed men” assertion). The original v1 remains in `archive/quality-strong-v1.md`; the full change record and reasoning are in `archive/quality-strong-revisions.md`. Other fixtures were not changed.

## Blind-use rules

1. Do not show the reviewer the filename, this README, the fixture table, or the expected order. Copy the body of the fixture into the prompt as an untitled or neutrally titled chapter.
2. For the quality ladder, give the three texts in a separate fresh session each. Do not tell the reviewer that one is strong and one is weak.
3. For version comparison, assign the two versions to "Text A" and "Text B" with a random order. Keep the mapping in the test record outside the reviewer's context. Do not call either one "the new version." For a stronger control, run a second blind pass with the A/B order swapped.
4. For the blind-chapter test, do not add the genre, a synopsis, or "this is missing prior chapters." The reviewer should notice the limits of the material themselves.
5. Do not reveal earlier ratings, the purpose of the test, or the calibration targets before the review is finished.
6. Do not rewrite or "improve" the fixture before the test. Record the SHA-256 of the exact text used if possible.

Keeping the filenames out of the prompt matters: a reviewer who is told a text is "weak" can produce a lower score for reasons that have nothing to do with the prose.
