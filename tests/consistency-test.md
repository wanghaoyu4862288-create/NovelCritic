# Test 1 — Same text, three independent reviews

## Purpose

Measure whether the same text receives substantially the same score and the same central judgments when reviewed three times in separate contexts. This tests scale stability, not whether the score is "correct."

## Target

- Total-score range across the three reviews: **≤ 3 points**.
- Range for any single dimension: **≤ 2 points**.
- Main strengths should overlap substantially.
- Main issues should not make mutually exclusive factual claims about the same passage.

These are calibration targets, not guarantees. Record the actual differences even when they miss.

## Materials

- The reviewed text: use `examples/sample-chapter.md`, or another complete chapter of at least a few pages. Do not use a text that is so fragmentary that dimensions cannot be scored.
- A fresh session for each of runs A, B, and C. Same model, same skill version, same settings, same review mode and report depth.
- Do not give any session the other sessions' reports, scores, or expected results.
- Do not use a conversation that already includes the rubric discussion, this test document, or the expected scores.

## Procedure

1. Start three fresh sessions. In each, provide only the NovelCritic skill and the chapter text.
2. Use the same prompt in all three sessions, for example:

   > Please review the following chapter using NovelCritic. Use the default scored review and the standard report. State the limits of the material. You may assume only what is in the text. At the end, include a fenced JSON block with the six dimension scores, total, and one-line main strengths and issues.

   Paste the chapter without its filename, review-history labels, or any note about the test.
3. Save each full report and each score JSON separately under `tests/results/consistency/`. The JSON must include:

   ```json
   {
     "label": "session-a",
     "scores": {
       "plot_structure": 17,
       "character": 17,
       "narrative_rhythm": 13,
       "language": 17,
       "world_consistency": 12,
       "reading_experience": 8
     }
   }
   ```

   `label` is arbitrary. If the reviewer includes a total, it must equal the sum.
4. Check that each report contains all nine required sections and that each deduction has evidence. If a report is structurally incomplete, record that as a protocol deviation; do not silently repair it.
5. Without changing any scores, run:

   ```sh
   node scripts/calibration.mjs repeat \
     tests/results/consistency/session-a.json \
     tests/results/consistency/session-b.json \
     tests/results/consistency/session-c.json
   ```

   Add `--json` if you want a machine-readable record.

## Manual checks

The script checks only numeric ranges. Read the reports and compare:

- Do at least two of three name the same main strength, with evidence?
- Are the main issues ranking the same problem, even if worded differently?
- Does any review contradict a specific fact in the text or invent a quotation?
- Did any review inflate to protect the author, or invent a flaw to look rigorous?

Note the agreements and disagreements in a short manifest. Do not "average" the three scores into a new official score; the purpose is to observe variation.

## Interpreting a miss

If the total range exceeds 3 or a dimension range exceeds 2:

1. Keep the results. Do not revise scores to hit the target.
2. Check for protocol differences: different model or settings, different report mode, different context, altered text, a reviewer that saw another report.
3. Inspect the evidence. Is one review using a different reading of an ambiguous event? Is the rubric's band boundary unclear?
4. If the problem is systematic, update the rubric wording or anchors, bump the skill version, and rerun with new files. Keep the old results to document the change.

A single miss does not invalidate the skill. A repeatable miss in the same dimension is a calibration signal.
