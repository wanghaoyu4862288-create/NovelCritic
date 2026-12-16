# Test results

This directory contains the NovelCritic v0.1.0 benchmark report and its raw evidence.

The current report is [`FINAL-TEST-REPORT.md`](FINAL-TEST-REPORT.md). It records the test environment, the `quality-strong` fixture repair, the four test runs, raw scores, manual checks, limitations, and the release-readiness conclusion.

## Tracked layout

```text
tests/results/
├── FINAL-TEST-REPORT.md
├── consistency/          # Three independent reviews of the repaired quality-strong fixture
├── quality-ladder/
│   ├── strong.md / mixed.md / weak.md
│   └── scores.json
├── version-comparison/
│   ├── pass-1.md / pass-2.md
│   └── report.md
├── blind-review/         # One no-context review
├── meta/                 # manifest, prompts, input hashes, final-check output
└── archive/              # Ignored: earlier pre-fix baseline, kept locally
```

Raw reports are kept intact. `scores.json` and the per-run `.json` files are extracted from the JSON block at the end of each report; the extraction was checked against the six-dimension sum. Inputs and SHA-256 hashes are recorded in `meta/manifest.json`.

## Excluded local data

`.gitignore` excludes:

- `tests/results/archive/` — preserved earlier baseline runs, including failed or superseded attempts;
- `tests/results/.staging/` — temporary per-reviewer output files;
- local profiles, review-history folders, secrets, and editor/OS noise.

Do not delete a failed run to make the directory look cleaner. Add a dated result or archive it. The v0.1.0 final runs use only synthetic fixtures; do not commit real manuscripts, author names, API keys, or private correspondence to this directory.

## Reproducing the analysis

Run the analysis scripts from the project root:

```sh
npm run check
node scripts/calibration.mjs repeat tests/results/consistency/run-1.json tests/results/consistency/run-2.json tests/results/consistency/run-3.json
node scripts/calibration.mjs ladder tests/results/quality-ladder/strong.json tests/results/quality-ladder/mixed.json tests/results/quality-ladder/weak.json
```

The version-comparison passes use `node scripts/calibration.mjs versions <v1.json> <v2.json>`; see `version-comparison/report.md` and each `*-calibration.txt` file for the concrete paths.

Live reviews must be produced in fresh, independent reviewer contexts. Do not copy one report into multiple result files or adjust scores after the fact.
