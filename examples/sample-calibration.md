# Calibration worked example (illustrative only)

> **These numbers are invented for format demonstration.** They were not produced by live reviews, are not a baseline, and must not be cited as test evidence. The real protocols are in `tests/`; run them in separate sessions and store the observed outputs.

This page shows how to turn three kinds of review output into the manual and numeric checks used by `scripts/calibration.mjs`.

## 1. Repeat-review target

Suppose three independent sessions score the same chapter:

| Dimension | Session A | Session B | Session C | Range |
|---|---:|---:|---:|---:|
| Plot and Structure | 16 | 16 | 17 | 1 |
| Character | 15 | 16 | 15 | 1 |
| Narrative and Pacing | 12 | 12 | 12 | 0 |
| Language and Expression | 15 | 15 | 14 | 1 |
| Worldbuilding and Consistency | 11 | 11 | 12 | 1 |
| Reading Experience | 7 | 7 | 7 | 0 |
| **Total** | **76** | **77** | **77** | **1** |

Each session's JSON file is minimal:

```json
{
  "label": "session-a",
  "scores": {
    "plot_structure": 16,
    "character": 15,
    "narrative_rhythm": 12,
    "language": 15,
    "world_consistency": 11,
    "reading_experience": 7
  }
}
```

Command:

```sh
node scripts/calibration.mjs repeat \
  tests/results/consistency/session-a.json \
  tests/results/consistency/session-b.json \
  tests/results/consistency/session-c.json
```

Expected command output for these illustrative numbers:

```text
Repeat review (targets: total range <= 3, dimension range <= 2)
  totals: 76, 77, 77 | range 1
  dimension ranges: plot_structure=1, character=1, narrative_rhythm=0, language=1, world_consistency=1, reading_experience=0
  numeric target: PASS
  strengths/issues overlap: MANUAL CHECK
```

The numeric target passes in this example, but the test is not complete until the reports' strengths and issues have been compared. The script cannot tell whether three reviewers found the same problem.

## 2. Quality-ladder target

An illustrative ordering from the three fixture tiers:

| Label (hidden from reviewer) | Total | Expected relation |
|---|---:|---|
| strong | 88 | highest |
| mixed | 76 | middle |
| weak | 58 | lowest |

Command:

```sh
node scripts/calibration.mjs ladder \
  tests/results/quality-ladder/strong.json \
  tests/results/quality-ladder/mixed.json \
  tests/results/quality-ladder/weak.json
```

Expected command output for these illustrative numbers:

```text
Quality ladder (expected strong > mixed > weak; min spread 8)
  totals (strong-case, mixed-case, weak-case): 88, 76, 58 | spread 30
  ordered: yes | all 80-90: no
  target: PASS
  rationale check: MANUAL CHECK
```

The labels shown in parentheses are whatever labels were saved in the JSON files. Do not put those labels in the reviewer's prompt.

## 3. Version comparison

An illustrative blind comparison, with v1 lower than v2:

| Dimension | v1 | v2 | Delta |
|---|---:|---:|---:|
| Plot and Structure | 15 | 17 | +2 |
| Character | 16 | 17 | +1 |
| Narrative and Pacing | 11 | 12 | +1 |
| Language and Expression | 15 | 16 | +1 |
| Worldbuilding and Consistency | 10 | 10 | 0 |
| Reading Experience | 7 | 8 | +1 |
| **Total** | **74** | **80** | **+6** |

Command:

```sh
node scripts/calibration.mjs versions \
  tests/results/version-comparison/v1.json \
  tests/results/version-comparison/v2.json
```

Expected command output for these illustrative numbers:

```text
Version comparison (no automatic pass/fail)
  totals (Text A, Text B): 74, 80 | delta 6
  dimension deltas: plot_structure=+2, character=+1, narrative_rhythm=+1, language=+1, world_consistency=0, reading_experience=+1
  interpret direction against the actual edits. Manual check required.
```

There is no automatic pass/fail. A positive delta is not self-justifying: the reviewer must connect each change to actual edits, and a version can improve one dimension while regressing another. If the revision adds an unexplained thread, world/consistency might fall while a scene-level dimension rises.

## Recording the manual checks

For each run, add a short manifest next to the JSON outputs:

```text
Skill version: 0.1.0
Date: 2026-12-16
Model/settings: (record what you used)
Protocol: standard report, default mode, fresh sessions
Observed differences: ...
Overlapping strengths: ...
Overlapping issues: ...
Protocol deviations: ...
Interpretation: ...
```

Never repair a failed run by editing the scores. If you change the rubric, repeat the test with a new version and keep both sets of results.
