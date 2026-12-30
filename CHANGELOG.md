# Changelog

All notable changes to NovelCritic are documented here. The format follows the spirit of Keep a Changelog; versions use semantic-ish numbering while the project is pre-1.0.

## [0.2.1] - 2026-12-30

- Evaluate voice and context while checking genuine errors. Require paired evidence for conflicts and retain uncertainty in recommendations.
- Avoid treating hybrid views as independent support or counting one effect twice. Separate closure and reading momentum from new suspense. Scoring remains unchanged.
- Limit installation to listed files and runtime dependencies. Summaries may still lose qualifications. Small comparisons do not establish overall superiority.

## [0.2.0] - 2026-12-20

### Added

- Optional quotation checker, `scripts/verify-quotes.mjs` (also available as `npm run quotes -- ...`), using MIT `micromark` `4.0.3` for Markdown code/text-block/inline-HTML/autolink/HTML-flow structure and MIT `parse5` `8.1.1` for source-offset HTML-flow tokenization. The lockfile contains 31 runtime packages (30 MIT, 1 BSD-2-Clause `entities`, about 1.76 MB); Node requirement is now `>=20.19`. NovelCritic retains its own extraction, multi-source lookup, strict matching, and reporting. It extracts only outermost curly `“...”`, corner `「...」`, and paired ASCII double-quoted spans, decodes selected Markdown ASCII-punctuation escapes outside code while preserving code-internal backslashes and never decoding sources, checks one or more supplied UTF-8 sources, rejects empty sources, and reports malformed delimiters/invalid encoding. LF, CRLF, and isolated CR positions are tracked as single line breaks; columns remain UTF-16 code-unit offsets. Both delimiters of a top-level ASCII candidate must be in the same Markdown paragraph/heading or retained ordinary-text region of parsed HTML flow; candidates crossing those boundaries or outside recognized regions fail closed as ambiguous. Within one region, empty/whitespace-only or boundary-wrapped candidates and spans separated by prose, punctuation, or code fail closed as `ambiguous_ascii_quote_sequence`; clean adjacent spans separated only by whitespace, escaped inner quotes, and mixed non-ASCII nesting remain supported. Separate regions are checked independently. `autolink` interiors are hidden. Block `htmlFlow` is no longer wholly hidden: parse5 preserves ordinary text quotation candidates while masking tags/attributes/comments/declarations/processing instructions and keeping real outer curly/corner quotes across HTML blocks extractable. Inline HTML is parsed locally within each micromark paragraph/heading block and never across a Markdown block boundary. Markdown `definition` subtrees (label/destination/title), resolved full-reference second `reference` labels, link/image inline `resource` ranges, code, autolinks, and backslash-escaped `<` are masked in equal length with original UTF-16 offsets preserved; first visible labels remain eligible and unresolved references remain ordinary visible text. This prevents hidden definition titles/labels and `<script>`/`<style>` in reference labels from leaking quotations or opening raw-text, and prevents ASCII double quotes in valid definitions from causing false ambiguity. Blockquote-contained `htmlFlow` slices are conservatively masked whole and reported `incomplete` because micromark offsets include `\n> ` continuation markers that cannot safely be passed to parse5 as HTML without a complete reconstruction mapping; top-level HTML-flow validation is unchanged and plain blockquote quotations remain checked. parse5 Tokenizer is the primary source of actual tag/comment/declaration ranges and errors; it drives `SCRIPT_DATA`/`RAWTEXT`/`PLAINTEXT` states explicitly. A per-block parse5 tree pass audits emitted start tags: tokenizer-accepted tags micromark misses (`<script/x>`, `<script x=>`, `<script <x>`, etc.), PI/CDATA/comment-boundary cases, malformed ordinary attributes, and ignored nested tags are handled without treating AST nodes as the only proof. Tokenizer errors on emitted tags and start tags absent from the explicit tree are unsupported/incomplete; clean syntax is masked by its token range. This prevents `</div title="fake">` and ignored `<body @click=x title="fake">` attributes from leaking while preserving real prose. It also keeps pseudo-tags from consuming another Markdown paragraph and keeps `[x](<script>)` / `[x](url '<script>')` inside Markdown resource syntax rather than opening raw-text. Raw-text ranges run from exact parse5 `startTag.startOffset` through matching `endTag.endOffset`, or to the end of the containing Markdown block when unclosed; they never use the possibly zero-length outer element location and never consume a later block. Inline raw-text spans are unsupported and force `incomplete`; ordinary quotations before/after closed elements remain checked but never make verified. Parse5 `#text` nodes are trusted only when their original source slice reconciles with `node.value` after HTML line-ending normalization; ignored nested `body`/`form` tags, misplaced DOCTYPE merged into text, entity-decoding mismatches, and unexplained non-whitespace source gaps are masked and unsupported. Known AST syntax gaps plus parse5-tokenizer-verified orphan end tags keep normal nested HTML and cross-line outer quotations working. JSON adds `status` (`verified`, `no_quotes_found`, `incomplete`, `failed`), `coverage`, and `incompleteReasons`; legacy `ok` remains true for no-quote/incomplete cases, so consumers must require `status === "verified"` rather than ok/exit 0. Human headings are PASS, NO QUOTES FOUND, INCOMPLETE, or FAIL. Escape decoding remains context-limited for raw HTML/autolinks within an enclosing quote; line-end backslash hard breaks and HTML entities are not rendered. No fuzzy matching and no semantic-support verdict. Thirty-three new Node tests cover extraction, mismatch detection, multiple sources, nested/adjacent/escaped quotes, empty/whitespace inner ASCII, paragraph/heading separation, code/punctuation-separated candidates, cross-block ASCII and later legal quotes, HTML flow ordinary text vs syntax, cross-line outer curly/corner HTML quotations, block/inline raw-text in same-line/multiline layouts, PI/CDATA/comment boundary prefixes, all eight raw-text tags with malformed tokenizer-accepted starts, unclosed raw-text through block end and adjacent elements, malformed ordinary-tag attributes, ordinary math/comparisons and escaped `<`, parse5 ignored-tag recovery and source reconciliation, F1 ignored end/start tag attribute leaks, F2 cross-paragraph pseudo-tag isolation, F3 link destination/title resources containing `<script>`, N1 ordinary/nested blockquote HTML-flow conservative incomplete and plain blockquote preservation, N2 definition label/destination/title, reference link/image second labels, visible first label, undefined references, ASCII title quotes and hidden script/style, real quotations alongside unsupported regions, CR/CRLF/LF positions, status/CLI JSON/human/exit-code consistency, raw hard-break/entity behavior, micromark code boundaries including true indented code, empty sources, malformed delimiters, encoding, and installation. The installer copies the production dependency closure (including parse5/entities) into installed skill copies; CI installs from the lockfile.
- Documentation now points reviewers to the optional checker during evidence collection and self-check, clarifies UTF-8/escape behavior, and says reviewer coinages/labels should use emphasis rather than quotation marks so every checked span is genuinely source text. The older illustrative sample reviews predate this strict checker and are not guaranteed to pass it.

### Verified

- Mechanical validation passes: 41 required files checked with 0 errors/warnings and 60/60 Node tests passing. The six historical regression reports still verify at their original matched counts (59/59, 63/63, 22/22, 49/49, 57/57, 36/36).
- The quotation checker's foundation fixes, including conservative handling of blockquote-contained HTML flows and masking of hidden definition/reference syntax, passed independent read-only review after the N1/N2 corrections.
- A first private real-chapter pilot used one historical Hybrid Deep review against 33 original-text sources. Positive verification was `verified` with 72/72 quotations matched and exit 0; a copied report with one character changed in one quotation was `failed` with 71/72 matched, one unmatched quotation, and exit 1. Independent read-only rechecking confirmed the checker results and also caught one source-index transcription error in the High experiment report. The error was corrected in that private report and rechecked; the original failed review evidence is preserved. No raw novel text, report, source mapping, or private pilot artifact is included in this repository.

### Changed

- Version metadata is updated to `0.2.0` in `package.json`, `package-lock.json`, `rubric.json`, `SKILL.md`, structural validation, and tests. This is a pre-1.0 feature release: the optional quotation checker and its explicit dependencies are new; the six scoring dimensions, weights, anchors, grade bands, total formula, `scoring_method`, and existing review modes are unchanged.
- The pilot verifies mechanical textual presence only. It does not validate score quality, semantic support, whole-volume stability, or every Markdown/HTML edge case. The private novel, its reading memory, and the independent review reports remain outside the repository.

### Planned / not yet measured

- Repeat the v0.1.0 baseline in separately persisted DSH sessions and broaden it to longer chapters, additional model versions, and low-end scoring calibration.
- Resolve the residual `quality-strong` ambiguities reported by the final benchmark and re-run the affected tests.
- Add more diverse fixtures (voice, genre, excerpt lengths, non-Western settings).
- Verify discovery and report behavior on Agent Skills clients beyond DSH.
- Provide optional adapters for running the live protocols automatically. The current scripts analyse results; they do not call a model.
- Consider a documented migration format for future `scoring_method` changes.

## [0.1.2] - 2026-12-18

Bug-fix and hybrid-review guidance patch. The six dimension weights, scoring anchors, grade bands, total formula, and `scoring_method` remain unchanged, and the five existing specialized modes keep their rules.

### Added

- Optional **hybrid review** (`references/modes.md` section F): one reviewer, one six-dimension score set, and one nine-section standard/deep report. Section 3 adds clearly labeled `编辑视角评价` and `读者视角评价` plus an agreement/disagreement note (`3.7` standard, `3.9` deep). Editor perspective covers craft diagnosis; reader perspective covers comprehension, memory burden, transitions, questions while reading, and emotional experience. Discordant judgments are kept and explained, never forced or averaged.
- Reader-perspective knowledge boundary: reconstruct what the text has made available at a given reading point without pretending the reviewer is ignorant of supplied later material. The reader is stated as a plausible single-reviewer perspective, not fabricated audience data or a second agent.
- Hybrid review eval case, report-template checks, history-compatibility regression, and a manual/live hybrid regression protocol in `tests/regression-test.md`.
- Explicit fail-closed scope rule for missing, empty, whitespace-only, or only-metadata input, and for long text that cannot be read completely: ask for text or segment it, state actual coverage, and never total unsupported dimensions.

### Fixed

- `scripts/calibration.mjs`: exported repeat/ladder/version analyses now normalize and validate result-shaped objects as well as file paths. Previously a caller-supplied object with a forged or stale `total` could bypass `computeResult` and produce a false PASS.
- `scripts/history.mjs`: optional `notes` must be a string; objects, arrays, numbers, and null are rejected without changing the history file instead of being silently stored as `[object Object]` or other stringified values.
- CLI robustness: `score.mjs` and `calibration.mjs` reject unknown options; `history.mjs` rejects unknown options, options not valid for the current command, stray positional arguments, and unknown commands with controlled errors. Empty/malformed JSON score input remains a controlled error with no stdout.
- Installer now excludes dev-only `AGENTS.md` as well as `.dsh`, `.git`, `node_modules`, `.github`, and `tests/results` (except its README). Help text and README match, and a behavior test verifies the installed copy is self-contained; this prevents a repository-memory entrypoint that references the non-installed `.dsh/memory/` from shipping inside the skill.

### Changed

- Version metadata updated to `0.1.2` in `package.json`, `rubric.json`, `SKILL.md`, structural validation, and the package test; the historical v0.1.0 benchmark and v0.1.1 notes remain intact.
- `references/output-template.md`, `references/evaluation-procedure.md`, `references/calibration.md`, `README.md`, and the test-maintenance notes document the optional hybrid contract and the 0.1.2 fixes without rewriting existing report or scoring rules.

### Verified

- `npm run check`: 40 required files, 0 errors, 0 warnings; 27 unit tests pass (0 failed).
- Mechanical checks cover the unchanged rubric/weights and grade bands, append-only history, malformed/empty CLI input, unknown options, hybrid history compatibility, original mode documentation, both report depths, the hybrid contract labels, and self-contained installer output.
- Single-pass isolated-context Live regression used a fresh installation of v0.1.2 with one new reviewer context per case (same reviewer model; not persisted DSH sessions, not a repeated-score benchmark):
  - Hybrid Standard: 92/100 (`17+18+14+18+15+10`), nine top-level sections, section 3.7 with both labeled perspectives and agreement/difference note, one six-dimension score table; 59 quoted spans matched the supplied chapter after whitespace normalization.
  - Hybrid Deep: 91/100 (`18+18+14+18+14+9`), nine sections including 3.1–3.9, section 3.9 with both labeled perspectives, one score set; 63 quoted spans matched.
  - Reader-only: no six-dimension scores, total, grade, or publication recommendation; 22 quoted spans matched.
  - Strict-editor (standard): 75/100 (`14+14+12+15+13+7`), nine sections, no hybrid subsection or labels; 49 quoted spans matched.
  - Continuity check: no scores; five confirmed conflicts separated from open questions and insufficient-material items; 50 quoted spans matched.
  - Extra default-standard mode-isolation check: 93/100 (`18+18+15+18+15+9`), nine sections, no hybrid subsection or labels; 36 quoted spans matched. This supports that the optional hybrid content did not enter the default path.
  - Raw reports and the local audit are preserved under ignored `tests/results/.staging/v0.1.2-live/`, not added to the tracked benchmark evidence.

### Not claimed

- No new controlled live benchmark, repeated-review stability run, persisted-DSH-session calibration, or quantitative judgment of hybrid report quality was run. Single-pass isolated-context Live checks and mechanical contract tests cannot prove general model behavior or long-term stability; the raw single-run outputs are local evidence, not a statistical baseline. Repeated live checks remain the qualitative follow-up described in `tests/regression-test.md`.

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
