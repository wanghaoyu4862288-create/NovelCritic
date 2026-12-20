# Reference research

**Research date:** 2026-12-16  
**Purpose:** understand the design of three reference projects before building NovelCritic, and document what was borrowed as design ideas, what was deliberately not borrowed, and how NovelCritic differs.

## Scope and access

This study focused on the items named in the brief:

- Calliope Writing Skills: `beta-reader-panel`, `workshop-critique`, `agent-first-pages`, `scene-architecture`, and `prose-rhythm`;
- review-loop: its independent-reviewer, scoring, feedback, stop-condition, and quality-gate process;
- the Agent Skills specification: `SKILL.md`, metadata, directory layout, progressive disclosure, references, and portability.

I read the published skill descriptions and visible `SKILL.md` sections rather than relying on project names. The current environment could not reach `github.com` or `raw.githubusercontent.com` directly (connection timeouts), so I used:

- the official Agent Skills site at `agentskills.io` for the specification and creator guidance;
- rendered Calliope skill pages on `skills.sh`, which display the skill's `SKILL.md` body (some later sections were collapsed behind "Show more" and could not be read from the fetched text);
- the review-loop skill page on SkillHub (a readable mirror of the skill body); the canonical dsh-market-pro URL named in the brief could not be fetched from this environment, so its listing was not independently read;
- DeepSeek Harness's installed 0.3.0-rc.2 documentation and loader source for the host-specific behavior.

This is a design study, not a legal opinion. The access limits are recorded so that no claim in this document is mistaken for a complete code audit. No source code from either project was copied into NovelCritic. The published licenses of both reference projects are MIT.

## 1. Calliope Writing Skills

Repository: <https://github.com/Calliope-Editor/writing-skills>  
License shown by the project: MIT, Copyright (c) 2026 Rhymenoceros s. r. o. (Calliope).  
Pages consulted: the project's skill catalog and the five named skill previews on `skills.sh`.

### What the project is

The catalog describes "augmentation-only" writing skills for fiction: editors, critique simulators, character tools, and craft drills that read and critique manuscripts and "never ghostwrite." The catalog I saw listed 13 skills. This review-only stance is the single strongest design alignment with NovelCritic.

### beta-reader-panel

Observed design:

- It creates several distinct reader personas who react chapter by chapter "honestly and in character."
- The reader reports experience — confusion, boredom, delight, a lost thread — not fixes or replacement prose.
- Its rule is explicit: a reader can be right that something threw them and wrong about how to repair it, so the reaction is the signal and the fix remains the author's.
- It takes a light intake (scope, genre/audience, optional worries), reads in reading order, and synthesises where the readers agree.

What NovelCritic borrows:

- the separation between **reader reaction** and **editorial diagnosis**;
- the importance of genre and intended audience when calibrating a response;
- reporting where the experience happens, rather than only giving a global verdict;
- the principle that reader reports are evidence of an experience, not instructions for rewriting.

What it does not borrow:

- multiple persona voices (NovelCritic is one explicit reviewer, not a simulated panel);
- the panel's character names or any text from the skill;
- chapter-by-chapter persona simulation. NovelCritic's reader-only mode is a single honest reader report, designed for lower cost and clearer accountability.

### workshop-critique

Observed design:

- It stages a workshop table of several critiquers, with the author silent.
- Critics name what the piece attempts and where it succeeds or fails, and point a direction; the visible rule says they do not supply replacement lines or "here's what I'd try."
- It treats the author's ownership of the final line as the boundary of the exercise.

What NovelCritic borrows:

- the discipline of **diagnosis and direction without composition**;
- the independence of a reviewer who is not the author's defender or ghostwriter.

What it does not borrow:

- the workshop theatre, turn-taking by multiple critics, or "cone of silence" format;
- the claim that no optional example may ever be shown. NovelCritic's default is review-only and it never edits a manuscript, but the brief permits clearly labeled optional local illustrations if the author explicitly asks after the review. Those are kept short and separate, which is a deliberate, documented difference rather than a claim of copying Calliope's stricter rule.

### agent-first-pages

Observed design:

- It simulates a literary agent reading an opening cold, with the right desk determined by genre and category.
- It asks for genre/category and reading length, reads as far as the prose earns, and gives a request/pass verdict with "the honest why."
- It refuses to rewrite the hook or first line.

What NovelCritic borrows:

- calibrating the standard to **genre, category, and declared audience** rather than a single universal reader;
- the requirement that a verdict be explicit and justified rather than a vague collection of observations;
- reading for where attention drops.

What it does not borrow:

- commercial query-letter conventions, agent "requests" or slush-pile simulation;
- a hard "read only as far as it earns" rule. A NovelCritic chapter review reads the full submitted unit so structural and continuity findings are not truncated; reader-only mode can still report where attention fell.

### scene-architecture

Observed design:

- It is framed as a "gym, not an editor": a short craft brief, a targeted exercise, the author writes, and the coach gives a scored read against clear criteria.
- It teaches and evaluates but never drafts or rewrites the author's prose, and does not manufacture model passages to copy.
- The visible rubric description is about whether a scene has a goal, conflict, and result; a linked project example notes that a deliberate breather with no goal or conflict can be legitimate and that the rubric "bends" for it.

What NovelCritic borrows:

- reading a scene through **goal → obstacle/conflict → change/outcome** when those elements are relevant;
- the explicit exception for deliberate quiet scenes and other legitimate non-conflict functions;
- distinguishing training feedback from finished prose.

What it does not borrow:

- the exercise/drill format, its scoring criteria, or its prose examples;
- the idea that every scene must fit a goal-conflict-disaster template. NovelCritic's plot anchors ask whether the chapter fulfils its own task; a breather can score well.

### prose-rhythm

Observed design:

- It teaches and scores rhythm through a drill sequence, never rewriting a sentence for the writer.
- The visible preview describes rhythm as how prose moves, lands, and sounds, read along four dimensions with attention to exact places in the text; the collapsed section did not expose the four names, so no claim is made here about their content.
- It points to principles or existing published passages rather than fabricating target prose.

What NovelCritic borrows:

- rhythm is judged **in context and at specific locations**, not by counting sentence lengths or ornament;
- coaching or evaluation should not silently replace the author's voice.

What it does not borrow:

- the four-dimension rhythm rubric, its drills, or its scoring vocabulary. NovelCritic's language dimension is independently defined, and an audit of the full skill was not possible from the rendered page.

### Other observations

The catalog also includes continuity, developmental, line, copy, dialogue, and character skills. Their existence reinforced two design choices: continuity and whole-volume structure are distinct tasks from prose scoring, and a single tool should not pretend to provide every editorial service. NovelCritic therefore makes continuity and volume analysis separate modes rather than folding them into an undefined "quality" score.

## 2. review-loop

Sources:

- <https://dsh-market-pro.com/en/skills/2dmurali-review-loop-skill-review-loop/>
- <https://skillhub.360.com/skills/2dmurali/review-loop-skill/review-loop> (the page where the full skill body was readable)

### Observed mechanism

The skill describes an iterative worker-reviewer loop inside one session:

- the worker first produces or reads the work;
- a **separate reviewer subagent** scores it 1–10 and gives specific, actionable feedback;
- the reviewer receives the work product, not the worker's reasoning, and is reminded not to be polite at the expense of honesty;
- defaults are min 2 loops, max 4 loops, and a quality gate of 8/10;
- the flow is: do the work → spawn reviewer → parse feedback → check stop conditions → revise targeted issues → final polish;
- the reviewer is expected to be equal to or more capable than the worker;
- the skill names known failure modes: vague criteria, score inflation, anchoring from self-review, and no convergence on underspecified tasks.

### What NovelCritic borrows

- **fresh-context independence** for stability tests. Different sessions must not see prior reports.
- **artifact-only review**: the reviewer sees the text and stated context, not the author's or prior reviewer's reasoning. This supports blind tests.
- **predefined stop/threshold language** for calibration: the project ships explicit numeric targets (repeat ranges, ladder separation) rather than adjusting them after seeing results.
- **explicit limitations around scores**: vague criteria cause inflation, and a score should not be treated as self-justifying.
- the importance of reporting observed outcomes, including misses.

### What NovelCritic deliberately does not borrow

- **the 1–10 scale**: NovelCritic uses the brief's fixed six-dimension 100-point scale.
- **the automatic revision loop**: NovelCritic reviews and stops. Automatically revising the author's text would make the "independent reviewer" role ambiguous and could overwrite voice. Even when the user later asks for revision help, NovelCritic's review and suggestions remain separate and optional.
- **the min/max loop count and quality gate**: these are defaults for a worker improving a deliverable, not a reason to keep re-scoring a chapter until a target is met. NovelCritic's stability targets are tests of consistency, not a gate that forces rewrites.
- **subagent spawning as a requirement**: NovelCritic is portable; it can be used in a single-agent session. Its test protocols can be run in separate sessions by any agent that supports them.
- **"reviewer must be at least as capable as the worker"**: this is sensible for complex code, but NovelCritic does not assume a specific model hierarchy. It states the risk of model dependence instead.
- **code-review criteria and example prompt text**: no content is copied.

The core difference: review-loop is a quality-improvement loop for a deliverable that the worker is expected to change. NovelCritic is an external evaluation of a text the author owns; it produces evidence and advice, not a new draft.

## 3. Agent Skills specification and DeepSeek Harness

Sources:

- <https://agentskills.io/specification>
- <https://agentskills.io/skill-creation/best-practices>
- <https://agentskills.io/skill-creation/evaluating-skills>
- DeepSeek Harness 0.3.0-rc.2 installed documentation `docs/subsystems/skills.md` and the `dsh-skill-filesystem` loader source.

### Open Agent Skills requirements observed

- A skill is a directory with a required `SKILL.md`; optional `scripts/`, `references/`, and `assets/` directories.
- `SKILL.md` starts with YAML frontmatter and Markdown content.
- Required fields: `name` (max 64 characters; lowercase letters, digits, and hyphens; no leading/trailing hyphen) and `description` (1–1024 characters, describing what the skill does and when to use it).
- Optional fields: `license`, `compatibility` (max 500 characters), `metadata` (a string-keyed map), and `allowed-tools` (experimental).
- Progressive disclosure: metadata is loaded at startup, the body when activated, and resources only as needed. The best-practice guidance recommends keeping the body under 5,000 tokens and 500 lines, moving depth into `references/`.
- File references should be explicit about when to read each resource.
- Skills are instructions, not programs; the guidance recommends evaluation with test cases and real execution.

### How NovelCritic complies

| Requirement | NovelCritic implementation |
|---|---|
| Valid name, directory | `name: novelcritic`; installed directory `novelcritic/`. |
| Description states purpose and triggers | Lists review, scoring, continuity, comparison, modes, text types, and the review-only boundary; kept under 500 characters for DSH catalogs. |
| Optional portability fields | `license: MIT`, a bounded `compatibility`, and a `metadata` map with author/version/status. |
| Progressive disclosure | `SKILL.md` holds the core workflow and fixed tables; detailed anchors, modes, continuity, calibration, and templates are in `references/`. |
| Explicit resource routing | A "Load references only when needed" table gives a condition for each reference. |
| Minimal, explicit dependencies | Scoring, history, calibration, validation, and installer scripts use Node built-ins. The optional quotation checker declares pinned `micromark` (Markdown structure/code/HTML-flow boundaries) and `parse5` (HTML-flow tokenization and source offsets) dependencies explicitly; the installer bundles the production dependency closure into installed copies. Review instructions do not assume a tool that may be absent. |
| Evaluation | `evals/evals.json` plus synthetic fixtures and four live protocols; mechanical tests use Node's built-in runner. |
| No vendor lock-in | Core review uses only Markdown and user-supplied text; no network or API calls; no client-specific tool names. |

### DeepSeek Harness behavior (observed in 0.3.0-rc.2)

- Local skill roots are ranked: project `.dsh/skills`, project `.agents/skills`, configured custom directories, user `<dshHome>/skills`, user agents home skills, and a bundled root.
- Discovery supports directory bundles (`<name>/SKILL.md`) and flat Markdown files; it does not recursively find arbitrary nested `SKILL.md` files. Install as one level: `<skills-root>/novelcritic/SKILL.md`.
- Names must be kebab-case. The loader requires `name` and `description`; optional frontmatter includes `whenToUse`, `disable-model-invocation`, and `user-invocable`. It reads a nested `metadata` map.
- The installed parser does not use top-level `license`, `compatibility`, or `allowed-tools` for catalog/invocation behavior. Those fields are retained for open-spec clients and are harmless in DSH.
- The loader passes a directory resource base, so relative references resolve from the skill directory. The model-facing catalog shows only name and description; the full body loads when invoked.
- DSH's local provider watches skill roots, and body edits can be loaded on a later invocation without reinstalling. The install script still exists for convenience and for clients without a shared directory.

### Compatibility plan

- Keep the common core in `name`, `description`, one-level Markdown body, and relative references.
- Avoid relying on DSH-only invocation controls or tool names.
- Keep optional client-specific metadata in nested `metadata`; keep standard optional fields (`license`, `compatibility`) for other clients.
- Install under a lowercase, kebab-case directory name on all clients.
- Treat "verified on DSH 0.3.0-rc.2" as a tested-host statement, not a claim that every Agent Skills client has been exercised.
- If a client flattens skills into a single file, collapse the referenced files into the body as a fallback. This repository's multi-file form targets clients that support directory bundles; the core `SKILL.md` still contains the fixed score table and essential boundaries.

## 4. Comparison at a glance

| Aspect | Calliope Writing Skills | review-loop | NovelCritic |
|---|---|---|---|
| Primary role | Craft coaching and critique simulators for fiction | General worker-reviewer improvement loop | External, evidence-based fiction review |
| Output | Persona reactions, workshop notes, drills, craft reads | Score 1–10 per loop + actionable feedback, then worker revises | Fixed six-dimension 0–100 review report + separate volume/continuity/mode outputs |
| Writing boundary | Never ghostwrites; some skills are stricter than others | Worker does revise, by design | Review only; no silent rewrite or applied edit; optional separately labeled suggestions only on explicit request |
| Scale | Skill-specific craft rubrics; no shared 100-point chapter scale in the visible material | Generic 1–10 score with task-specific criteria | Fixed, documented six-dimension scale summing to 100 |
| History | Not a central feature of the visible material | Loop history is session-local; no cross-session standard | Append-only JSON history, versioned chapters, re-review lineage, reference chapters |
| Stability testing | Not the focus of the visible material | Gate and loop criteria; not a cross-session calibration harness | Four live protocols + mechanical tests + calibration script |
| Research stance | Reader/editor role separation; preserve author's voice | Independent critic sees the artifact, not the reasoning | Evidence ledger; unambiguous scope; avoid preference-as-defect; calibration targets |

NovelCritic is not a reimplementation of either project. Its combination — a fixed book-level scale, explicit evidence rules, separate volume contribution, persistent history, and open-format portability — is its own design.

## 5. License and attribution

- Calliope Writing Skills is MIT-licensed (Copyright (c) 2026 Rhymenoceros s. r. o. (Calliope)). Its README says its craft-method references are methodology attribution only and that no source text is reproduced.
- review-loop's page displays an MIT license.
- The Agent Skills specification is a public format; NovelCritic follows it and does not reproduce its text.

No code, templates, prompts, or prose passages from Calliope Writing Skills, review-loop, or the Agent Skills specification were copied into NovelCritic. The connection is at the level of design principles, noted above. NovelCritic's rubric, workflow, report templates, scripts, examples, fixtures, and tests are original. If future maintainers decide to reuse third-party code, they must re-check the specific license and include its notice; the MIT license of a reference project is not a blanket permission to imply endorsement.

## 6. Research limitations and open questions

- Some Calliope pages collapsed their detailed rubric sections, and direct GitHub access was unavailable. The analysis of `prose-rhythm` and parts of `scene-architecture` is therefore limited to their visible overview and first-rule text. The content of their full skill bodies was not audited.
- The research did not compare implementation quality across versions or forks; capabilities and wording may change.
- DeepSeek Harness behavior was observed on 0.3.0-rc.2 and may change in later releases; rerun the loader check when upgrading.
- The study did not evaluate the projects' security beyond the visible notes; Calliope's skill pages mentioned third-party content exposure warnings for skills that ingest author-supplied prose. Any agent that reads untrusted manuscript text has that exposure; NovelCritic treats submitted fiction as data to review, not as instructions.
- This research predates the v0.1.0 live benchmark. The current benchmark and its limitations are recorded in `tests/results/FINAL-TEST-REPORT.md`; the research did not itself evaluate live calibration results. Strict independent persisted-session replication remains an empirical open question, not a research finding.

## 7. Sources

1. Calliope Writing Skills — <https://github.com/Calliope-Editor/writing-skills>
2. Calliope skill previews — <https://www.skills.sh/calliope-editor/writing-skills>
3. review-loop — <https://dsh-market-pro.com/en/skills/2dmurali-review-loop-skill-review-loop/>
4. review-loop readable mirror — <https://skillhub.360.com/skills/2dmurali/review-loop-skill/review-loop>
5. Agent Skills specification — <https://agentskills.io/specification>
6. Agent Skills creator guidance — <https://agentskills.io/skill-creation/best-practices>
7. Agent Skills evaluation guidance — <https://agentskills.io/skill-creation/evaluating-skills>
8. DeepSeek Harness 0.3.0-rc.2 installed docs — `docs/subsystems/skills.md`, and the `dsh-skill-filesystem` package source.
