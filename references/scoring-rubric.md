# NovelCritic scoring rubric

This file explains the fixed scale. `rubric.json` is the machine-readable source for maxima and grade labels; `scripts/score.mjs` reads it. The tables below must match it. Run `npm run validate` after changing either.

## Fixed dimensions

| Dimension | 中文 | Max |
|---|---|---:|
| Plot and Structure (`plot_structure`) | 情节与结构 | 20 |
| Character (`character`) | 人物塑造 | 20 |
| Narrative and Pacing (`narrative_rhythm`) | 叙事与节奏 | 15 |
| Language and Expression (`language`) | 语言与表达 | 20 |
| Worldbuilding and Consistency (`world_consistency`) | 世界观与一致性 | 15 |
| Reading Experience (`reading_experience`) | 阅读体验 | 10 |
| **Total** | **总计** | **100** |

Do not change these weights for a single review. If the author explicitly asks for a different scoring model, deliver that *in addition to* the default result and label it as a non-default model; do not replace the standard score.

All dimension scores are integers. The total is the sum of the six dimension scores. Reader-only and continuity-only modes do not use this scale.

## Overall grades

| Total | English | 中文 |
|---:|---|---|
| 95–100 | Exceptional | 极为优秀 |
| 90–94 | Excellent | 优秀 |
| 85–89 | Very good | 良好 |
| 80–84 | Good | 较好 |
| 75–79 | Above competent | 合格偏上 |
| 70–74 | Competent | 基本合格 |
| 60–69 | Clearly deficient | 存在明显不足 |
| 0–59 | Seriously deficient | 存在严重问题 |

## Dimension bands

For any dimension, compare its score with its maximum:

| Share of maximum | Band | 中文 |
|---|---|---|
| 90–100% | Excellent | 优秀 |
| 80–89% | Good | 良好 |
| 70–79% | Competent | 合格 |
| 60–69% | Weak | 较弱 |
| Below 60% | Seriously deficient | 存在严重问题 |

Useful integer ranges:

| Max | Excellent | Good | Competent | Weak | Seriously deficient |
|---:|---|---|---|---|---|
| 20 | 18–20 | 16–17 | 14–15 | 12–13 | 0–11 |
| 15 | 14–15 | 12–13 | 11 | 9–10 | 0–8 |
| 10 | 9–10 | 8 | 7 | 6 | 0–5 |

These are calibration bands, not quotas. A well-executed quiet chapter can score 18/20 on structure; a loud but incoherent chapter can score below 12.

## How to choose a score

1. Read the whole submission first, then gather evidence.
2. Pick the band that describes the dimension's overall performance, weighing the whole submission rather than one vivid sentence.
3. Place the integer inside that band. Move up only for evidence that resolves the band's typical weaknesses; move down only for evidence that creates additional cost.
4. Explain the decisive strength or problem in one or two sentences with a short quotation or precise reference.
5. If no material problem exists, do not deduct. If the material is insufficient, mark the dimension unscored instead of guessing.

Bands are deliberately performance-based, not effort-based. Length, complexity, vocabulary size, and the reviewer's enjoyment are not scores by themselves.

## 1. Plot and Structure — 20 points

**What it covers:** causal links among events, clarity and weight of conflict, effectiveness of turns, preparation and payoff, information arrangement, the chapter's completion of its narrative task, repetition or inert sequence, and fit between ending and purpose.

**Score anchors**

| Points | Descriptor |
|---:|---|
| 18–20 | The causal chain is clear and consequential; conflict has a discernible stake; turns are prepared; scenes earn their place; the ending serves the chapter's chosen task. |
| 16–17 | Mostly coherent and purposeful, with minor convenience, redundant beats, or an ending that works but is not fully earned. |
| 14–15 | The main line is understandable, but coincidence, unclear stakes, weak setup, or redundancy causes noticeable drag or confusion. |
| 12–13 | Causality is unreliable; the chapter drifts, repeats itself, or resolves without earned consequences. |
| 0–11 | Events are disconnected or arbitrary; conflict and progression barely function. |

**Do not penalise:** absence of battle, romance, reversal, or overt conflict; a setup, breather, aftermath, or atmosphere chapter that performs its function; an open ending chosen for suspense. Distinguish "the event is not interesting to you" from "the event is organised ineffectively" and from "the event contributes to the volume."

**Evidence prompts:** What does the protagonist want in this chapter? What prevents it? Which sentence or beat makes the turn credible? Does the chapter end on a consequence or merely stop?

## 2. Character — 20 points

**What it covers:** consistency of behaviour with established character and available knowledge, distinctiveness, differences between characters, relationship movement through interaction, credible emotional change, agency, whether characters function only as plot devices, and believability of choices.

**Score anchors**

| Points | Descriptor |
|---:|---|
| 18–20 | Choices are specific and grounded in desire, knowledge, and pressure; characters sound and act differently; relationships change through the scene; emotion is earned; agency matters. |
| 16–17 | Mostly credible and distinct, with some generic choices, limited interior pressure, or a relationship that moves only slightly. |
| 14–15 | Motivations are thin or partly unclear; behaviour is sometimes convenient; distinctions between characters are largely labels rather than choices. |
| 12–13 | Characters mainly transmit plot; actions contradict what the reader knows without a reason; relationships are static or ornamental. |
| 0–11 | Voices and choices are interchangeable, erratic, or absent; people function as puppets. |

**Do not penalise:** hiding information, misunderstanding, hesitation, mistakes, or morally objectionable behaviour when it follows from the character's knowledge and situation. An unlikeable character is not automatically a failure. Do consider whether the text gives the reader enough to understand the choice.

**Evidence prompts:** What does the character know at this moment? What do they do that only they would do? Where does the relationship change? Is the change shown through action or only asserted?

## 3. Narrative and Pacing — 15 points

**What it covers:** viewpoint stability, scene transitions, timing of information, flow, drag or abrupt jumps, variation between scenes, unnecessary restatement, and control of attention.

**Score anchors**

| Points | Descriptor |
|---:|---|
| 14–15 | Viewpoint is controlled; information arrives when it is useful; transitions are clear; pacing shifts deliberately and the reader is led to the important beat. |
| 12–13 | Mostly smooth, with a slow patch, a rushed transition, a viewpoint wobble, or redundant explanation that costs some momentum. |
| 11 | Noticeable pacing or viewpoint problems interfere with following or feeling the chapter. |
| 9–10 | The chapter repeatedly stalls, jumps, explains too much, or shifts attention without preparation. |
| 0–8 | Narrative control fails; the reader cannot reliably follow what happens or from whose perspective. |

**Do not penalise:** a quiet or slow scene that is doing genuine work; summary when compression is the right choice; experimental sequencing that is intelligible and effective; a chapter without a cliffhanger. Compare speed with the chapter's task, not with a generic template.

**Evidence prompts:** Where do you learn what you need to know? Where did you lose orientation? Is the pace change motivated by a change in scene, tension, or purpose? Does the text repeat information the reader already has?

## 4. Language and Expression — 20 points

**What it covers:** naturalness and accuracy, clarity, sentence rhythm, dialogue differentiation, effective description, excess ornament, mechanical errors, ambiguity, and the stability of the author's voice.

**Score anchors**

| Points | Descriptor |
|---:|---|
| 18–20 | Precise, natural, and controlled; rhythm fits the moment; dialogue carries voice; description does work; errors are negligible; style feels deliberate rather than imposed. |
| 16–17 | Clear and generally effective, with some flat or generic phrasing, minor rhythmic clumsiness, or a few slips that do not block reading. |
| 14–15 | Understandable but imprecise, repetitive, clichéd, rhythmically uneven, or weakly differentiated in dialogue; errors or ambiguities distract at points. |
| 12–13 | Awkwardness or ambiguity is frequent; voice is unstable; mechanical problems or overwriting materially slow reading. |
| 0–11 | Language repeatedly blocks comprehension or meaning collapses. |

**Do not penalise:** plain vocabulary, short sentences, a deliberately consistent simple style, regional or period diction used coherently, or a stylistic choice that serves the scene even if you would not use it. Do not reward complexity, rare words, or decorative prose by themselves. Separate slips from intentional voice; if unsure, call it an ambiguity and quote it.

**Evidence prompts:** Which line is doing precise work? Which line is vague, redundant, or confusing? Does dialogue distinguish speakers when names are removed? Is the rhythm appropriate to the scene, or merely uniform?

## 5. Worldbuilding and Consistency — 15 points

**What it covers:** internal consistency of rules and consequences, ability systems, character knowledge, timeline, places, objects, organizations, relationships, integration of world information, and ad hoc rule changes.

**Score anchors**

| Points | Descriptor |
|---:|---|
| 14–15 | Rules and facts remain consistent with supplied material; consequences follow; world information enters through action and need; character knowledge stays within plausible limits. |
| 12–13 | Mostly consistent, with minor loose ends, lightly integrated exposition, or a local question that needs later confirmation. |
| 11 | A noticeable contradiction, convenience, or knowledge problem weakens the chapter's credibility, though the world is still legible. |
| 9–10 | Several conflicts or rule bends; exposition displaces scene; characters act on information they should not have. |
| 0–8 | The world is contradictory or arbitrary, or facts behave however the scene needs. |

**Do not penalise:** an unexplained mystery, a rule the text has not yet revealed, a deliberate unreliability, a limited material scope, or a gap that only exists because no setting bible or prior chapters were supplied. Distinguish a confirmed violation, an open question, and a possible future explanation.

**Evidence prompts:** Which supplied rule applies? Where does the text state it? What does the character know, and when did they learn it? Is this a contradiction with confirmed canon, or simply an unexplained element?

## 6. Reading Experience — 10 points

**What it covers:** engagement, desire to continue, emotional effect, memorability, clarity of information, and whether the reader has a reason to keep reading.

**Score anchors**

| Points | Descriptor |
|---:|---|
| 9–10 | Compelling and memorable; the reader is oriented, affected, and motivated to continue; at least one image or beat lingers. |
| 8 | Engaged and mostly clear, with some lulls or a modest hook. |
| 7 | Readable but intermittent; interest and clarity fluctuate. |
| 6 | Effortful; confusion or flatness outweighs engagement. |
| 0–5 | The reader is likely to stop; the chapter gives little reason to continue. |

**Do not penalise:** a genre or subject you dislike; a story that is intentionally uncomfortable or unresolved; a quiet chapter with a real emotional or atmospheric payoff. State clearly when a reaction is personal preference rather than a claim about all readers. Evaluate experience for the apparent intended audience, while still noting craft problems that are independent of taste.

**Evidence prompts:** Where did attention rise? Where did it fall, and why? What do you remember after finishing? Is the desire to continue based on a question the text actually planted?

## Cross-cutting rules

- **Single-chapter score vs volume contribution.** Never adjust a chapter score because the chapter is setup, essential, or redundant in the volume; discuss that separately.
- **Evidence over volume.** Three clear supporting passages outweigh a page of adjectives. Lack of evidence is not proof of a defect.
- **Context and reader memory.** Unprovided prior chapters, canon, or setting material are scope and confidence limits, not defects. For later volumes, assume a returning reader who has read earlier material unless the user requests a new-reader or standalone assessment. Do not assume perfect recall or require the chapter to repeat old setup. Evaluate reader-memory burden only when the supplied text provides concrete evidence; if prior setup cannot be verified, state the limitation rather than deducting points. Internal ambiguity, broken causality, or contradiction in the supplied text remains a valid basis for evaluation.
- **No double counting.** One root cause may affect several dimensions only when it genuinely impairs each: explain the distinct cost in each dimension.
- **No mechanical quotas.** A chapter can be strong in five dimensions and weak in one. Do not invent a weakness so every report looks balanced.
- **No false precision.** If the material is too partial to judge a dimension, mark it unscored and do not issue a total.
- **No score drift by label.** "The author's favourite chapter," "the latest version," and "the fixed version" are not evidence. Review the text.
- **No auto-correction.** Do not make a new score match an old one. Re-derive it, then explain the difference if one exists.

## Changing the scale

The weights are intentionally hard to change, but not impossible for maintainers:

1. Edit `rubric.json` first. Update `references/scoring-rubric.md` and the table in `SKILL.md` to match.
2. Update the calibration targets in `rubric.json` if the test design changes.
3. Bump the skill/rubric version and add a CHANGELOG entry. Existing history uses `scoring_method`; do not mix incompatible methods silently.
4. Run `npm run check`; validator enforces 100 total and table/rubric agreement.

If you change the weights, old and new totals are not comparable. Mark the new scoring method rather than pretending the history is on one scale.
