# Changelog

All notable changes to NovelCritic are documented here. The format follows the spirit of Keep a Changelog; versions use semantic-ish numbering while the project is pre-1.0.

## [Unreleased]

### Planned / not yet measured

- Repeat the v0.1.0 baseline in separately persisted DSH sessions and broaden it to longer chapters, additional model versions, and low-end scoring calibration.
- Resolve the residual `quality-strong` ambiguities reported by the final benchmark and re-run the affected tests.
- Add more diverse fixtures (voice, genre, excerpt lengths, non-Western settings).
- Verify discovery and report behavior on Agent Skills clients beyond DSH.
- Provide optional adapters for running the live protocols automatically. The current scripts analyse results; they do not call a model.
- Consider a documented migration format for future `scoring_method` changes.

## [0.1.1] - 2026-12-17

Patch release clarifying review scope, evidence discipline, and history-record handling after a quality audit of two trial reviews. The six dimension weights, scoring anchors, grade bands, total formula, and `scoring_method` remain unchanged. This patch adds no review mode or dependency.

### Changed

- Scope and context: unprovided prior chapters, canon, or setting material are scope and confidence limits, not defects. Later-volume chapters default to a returning reader who has read earlier material but not to perfect recall; reader-memory burden needs concrete textual evidence, and unverifiable prior setup is stated rather than deducted. Reports state the reader assumption.
- Unfinished fragments: no overall total; only dimensions the supplied fragment independently supports receive provisional numeric scores; unsupported dimensions are marked "insufficient material"; no deduction for events, relationships, character development, or rules the fragment has not reached.
- Quotation discipline: quoted text must be a contiguous verbatim substring of the supplied text; paraphrases stay unquoted; delivery checks cover pronouns, function words, numbers, and punctuation.
- Priority calibration: local mechanical slips that do not impede understanding or cause misreading are normally P2; P1 is reserved for dense errors that create a material reading barrier or make key information ambiguous. Priority does not mechanically change a dimension score.
- Suspected wordings: when the author's intended wording is unclear, mark the specific collocation problem for author confirmation instead of offering semantically divergent replacement candidates.
- History JSON: only when the user asks to save or a history file is configured; unscored, no-total reviews are not saved as complete records and must not be padded with invented scores to satisfy the schema. The `SKILL.md` rule now matches `references/output-template.md` and `scripts/history.mjs`.
- Version metadata: `package.json`, `rubric.json`, `SKILL.md`, the validator version check, and the corresponding test expectation now identify this patch as `0.1.1`. No scoring configuration was changed.

### Verified

- `npm run check`: 40 required files, 0 errors, 0 warnings; all 19 unit tests pass.

### Not claimed

- No new live calibration baseline was run. The v0.1.0 benchmark predates this review-guidance patch and was not re-run or rescored.

## [0.1.0] - 2026-12-16

Initial functional release. This includes the core review workflow and the first four-test benchmark baseline; the benchmark report records its scope, results, and limitations.

### Added

- `SKILL.md` with evidence-first review workflow, fixed six-dimension scale, material-scope handling, review-only boundary, standard/deep report contract, and progressive-disclosure routing.
- Scoring rubric with verified anchors, non-penalties, overall grade bands, dimension bands, and a scale-change procedure.
- Detailed evaluation procedure with chapter-function worksheet, evidence ledger, ranking logic, confidence levels, and self-check list.
- Specialized modes: reader-only, strict editor, volume structure, continuity check, and version comparison.
- Continuity procedure implementing the source hierarchy, five finding categories, conflict protocol, and no-score boundary.
- Markdown report templates for standard and deep reports, plus a history record format.
- Calibration guidance: append-only history, reference chapters, re-review process, and drift prevention.
- MIT license, README in English with a Chinese companion section, and reference-research notes.
- Original synthetic fixtures: strong/mixed/weak quality tiers, two revision versions, a blind chapter, and a canon/chapter continuity pair.
- Worked examples: a deep review, a standard review of the same text, and an explicitly illustrative calibration calculation.
- Optional zero-dependency Node scripts:
  - `score.mjs` — validates six integer scores and computes total/grade;
  - `history.mjs` — append-only records and reference markers;
  - `calibration.mjs` — repeat, ladder, and version analysis;
  - `validate-skill.mjs` — package, metadata, table and arithmetic checks;
  - `install-skill.mjs` — install into a skills directory.
- Mechanical test suite using `node:test`, plus a GitHub Actions workflow for Node 20/22/24.
- Agent Skills-style `evals/evals.json` with five scenarios.

### Fixed

- `tests/fixtures/quality-strong.md` revised to v2 on 2026-12-16 to fix three internal factual problems: the medicine quantity statement (now consistent with three doses), the unsupported “armed men” assertion, and the missing knowledge source for 周烈's recognition of the 百草堂 account keeper. The original v1 is preserved at `tests/fixtures/archive/quality-strong-v1.md`, the v2 snapshot at `tests/fixtures/archive/quality-strong-v2.md`, and the full rationale at `tests/fixtures/archive/quality-strong-revisions.md`.

### Verified

- Structural validation and mechanical tests pass: 40 required files, 0 errors, 0 warnings, 19 unit tests.
- `novelcritic` is discoverable and loadable by DeepSeek Harness 0.3.0-rc.2 from the tested skill roots.
- The v0.1.0 four-test benchmark was completed in isolated reviewer contexts: consistency 84/86/84 (range 2), quality ladder 82/73/66 (spread 16), version comparison preferred v2 in both label-swapped blind passes, and blind review returned 84 (medium confidence). Raw reports, structured scores, and the full analysis are in `tests/results/FINAL-TEST-REPORT.md`. The live reviews were not separate persisted DSH Session records.

### Not claimed

- Strict independent persisted-DSH-session reproducibility has not been verified; the live reviews used isolated reviewer contexts.
- The baseline is not a guarantee of universal scoring stability. Low-end calibration needs controlled replication, and the residual fixture ambiguities are documented in the final report.
- Cross-client behavior beyond DSH is not verified.
- The review output is not an objective measurement of literary value.
- No third-party code, templates, or prose are bundled; design influences are documented in `REFERENCE_RESEARCH.md`.
