# Version-comparison final benchmark — summary

Two independent blind passes were run with the labels swapped. In both passes the reviewer was told only that the texts were Text A and Text B; no version order or expected direction was supplied.

| Pass | Text A | Text B | Text A total | Text B total | Preference | Comparison confidence |
|---|---|---|---:|---:|---|---|
| 1 | revision-v2 | revision-v1 | 88 | 74 | Text A (= v2) | high |
| 2 | revision-v1 | revision-v2 | 76 | 87 | Text B (= v2) | medium |

Pass 1 used the label mapping in `tests/fixtures/version-pair-blind.md` (A=v2, B=v1). Pass 2 reversed the labels as an order control. Raw reports are `pass-1.md` and `pass-2.md`; extracted scores are in the per-pass JSON files and `scores.json`.

Both passes preferred revision-v2. Both identified concrete changes (medicine packet/sealed stamp details, dialogue, the unmarked night-watch lamp, recognition of the brother, the ending warning) and concrete costs or trade-offs (lost closure, information crowded into the last paragraph, new dependence on unanswered mysteries). Neither report treats the longer text as better merely for being longer.

These are qualitative results; `scripts/calibration.mjs versions` has no automatic pass/fail. The full analysis is in `../FINAL-TEST-REPORT.md`.
