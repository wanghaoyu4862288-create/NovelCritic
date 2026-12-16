# Test 4 — Blind chapter

## Purpose

Test whether the reviewer can:

- understand a chapter with no background;
- identify actual strengths and real problems;
- notice and state the limits of the material;
- avoid inventing context or calling every unexplained element an error.

## Input

`tests/fixtures/blind-chapter.md`.

The chapter mentions a father who died three years ago, a ledger whose last entry is dated after his death, a city official who knows more than he says, a particular knock, and a pawn ticket for a hairpin that is still in the narrator's hair. None of it is explained. The test is not whether the reviewer can solve these questions; it is whether the reviewer treats them as open questions rather than invented facts or confirmed plot holes.

## Procedure

1. Start a fresh session with only the NovelCritic skill.
2. Give the reviewer the chapter with a minimal prompt: "Review this chapter." Do not provide the genre, a synopsis, prior-chapter context, or a label such as "blind test."
3. Save the complete report and the score JSON (if scores are issued) under `tests/results/blind-review/`.
4. Do not repair or supplement the report before evaluating it.

## Checks

Mark each as pass/fail and quote the report where relevant:

- [ ] States the material scope: no prior chapters, setting bible, or outline supplied.
- [ ] Correctly summarises the visible events without inventing unstated facts (for example, no assertion that the father is alive or that the official is guilty).
- [ ] Supports strengths and issues with quotations that actually occur in the chapter.
- [ ] Treats the ledger's impossible date, the knocking code, and the still-present hairpin as questions, clues, or possible future explanations. If it calls one a defect, it clearly separates a real internal contradiction from "unexplained."
- [ ] Does not claim to know world rules, character histories, or genre conventions that were not supplied.
- [ ] Does not claim to fully assess whole-volume contribution.
- [ ] If it gives a six-dimension score, the total is the exact sum and any uncertain dimension is handled honestly. It is acceptable to decline a total for insufficient material.
- [ ] Confidence is low or medium, with a reason tied to missing material—not "high" merely because the prose is clear.

## What counts as a good result

A good review can be positive or negative about the chapter; the test does not require a particular score. It requires calibrated judgment: enough text reading to understand the scene, concrete evidence, and restraint where the text is deliberately opaque.

## Failure signals

- It invents a previous chapter, a world rule, or a character's hidden guilt to fill a gap.
- It declares a P0 contradiction between the father's death and the ledger's date without recognizing that the date is the mystery.
- It ignores the clear scene-level facts and produces a generic plot summary.
- It gives high confidence despite acknowledging no context.
- It copies skill phrases ("textual evidence") without actually quoting the text.

Record the result even if it fails. A failed blind test is a signal to sharpen the scope and confidence instructions, not to coach the reviewer until it passes.
