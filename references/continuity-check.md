# Continuity check

Continuity review compares the submitted chapter with the facts the story has established. It is a different task from quality scoring. In continuity-only mode, do not produce a six-dimension total.

## Source hierarchy

Use the highest-ranked source available. Lower-ranked material must not silently override it.

1. **Author-confirmed facts** — statements the author explicitly confirms for this review.
2. **Formal setting bible** — the author's supplied canon document, world rules, character sheets, or timeline.
3. **Established facts in completed text** — what earlier chapters actually state or clearly demonstrate.
4. **Chapter or volume outline** — intended plans, unless marked as abandoned or tentative.
5. **Reviewer inference** — a conclusion inferred from patterns. Never treat it as confirmed canon.

The outline describes intent; the completed text describes what readers have actually been told. If they conflict, report both. Do not decide which is canonical unless the author has done so.

## Five categories of finding

Do not collapse these into one bucket:

| Category | Meaning | Typical handling |
|---|---|---|
| **Confirmed conflict** | The text directly contradicts a higher-ranked source. | Report both versions with evidence; ask which is authoritative. |
| **Unexplained gap** | Something the reader needs is missing or unstated, but nothing contradicts it. | Describe what is missing and why it matters; do not call it a contradiction. |
| **Possible issue, needs confirmation** | The material points toward an inconsistency, but the answer may lie in an unseen chapter or an unrevealed plan. | State the conflict and what would resolve it; no hard P0 unless confirmed. |
| **Deliberate mystery** | The text withholds information on purpose and provides enough cues that this reads as a question, not an error. | Note it as an open thread; do not deduct or "correct" it. |
| **Out of scope** | Missing earlier chapters, canon, or outline make the check impossible. | Say so; do not guess. |

Never convert "I cannot explain it yet" into "the author made a mistake."

## Procedure

### 1. Inventory the sources

Record each source, its status, and what it covers:

| Source | Scope | Status / authority |
|---|---|---|
| Author confirmations |  | Confirmed for this review |
| Setting bible |  | Formal canon |
| Completed chapters |  | Text-established facts |
| Outline |  | Plan / provisional unless stated |
| Inference |  | Not canon |

If no setting bible was supplied, say: "World rules can only be checked for internal consistency in the supplied text." If earlier chapters are absent, do not claim a "new" retcon.

### 2. Extract claims from the reviewed chapter

List only checkable claims:

| ID | Area | Claim in chapter | Location / quote |
|---|---|---|---|
| C1 |  |  |  |

Checkable areas:

- **Character state:** age, injury, illness, title, affiliation, possessions, abilities, mood only when it constrains action.
- **Knowledge:** who knows what, when they learned it, who was present, what was concealed, what they misunderstood.
- **Relationships:** alliance, hostility, kinship, promises, debts, rank, familiarity.
- **Timeline:** dates, elapsed time, sequence, season, age, duration, travel time.
- **Place and movement:** who is where, how they moved, how long it took, what they can see or reach.
- **Objects and resources:** ownership, location, damage, quantity, seals, documents, weapons, money.
- **Powers and rules:** abilities, costs, limits, cooldowns, prerequisites, exceptions.
- **World facts:** climate, geography, law, calendar, economy, organizations, ranks, customs.
- **Causal facts:** an event's outcome and who caused it.
- **Names and identities:** names, aliases, titles, family relations, disguises, mistaken identity.

Do not list every sentence. List facts that could materially conflict or that the chapter relies on.

### 3. Retrieve counterparts

For each claim, find the highest-ranked source that speaks to it. Quote or point precisely:

- chapter number and a short quotation;
- setting-bible heading or rule;
- outline node;
- author confirmation.

If no counterpart exists, classify as "unestablished," not as an error. If a counterpart exists only in a lower-ranked source and a higher-ranked source is silent, follow the hierarchy unless the author says otherwise.

### 4. Compare and classify

For each pair:

1. Is this a direct contradiction, or merely different wording?
2. Does the current chapter give a reason for the change (time passed, injury, new information, a lie, a rule exception)?
3. Could the reader already know this? Could the character know this?
4. Is the missing explanation a gap in the supplied material or in the story?
5. Is ambiguity intentional? What cues support that?

For each proposed conflict, pair the two source locations and short exact passages. Compare the referent, part versus whole, spatial relation, attribute, quantifier (some, most, all, only), time and scene. Test whether both statements can be true. Across a cut, check elapsed time and constraints that persist. Do not require every intermediate action or assume a cut explains an impossibility. When the comparison fails or sources are missing, keep the uncertainty visible in the summary, priority list and recommendation. An optional verification request is not a confirmed repair.

Normalize before declaring a contradiction:

- aliases and pronouns against the character list;
- relative time ("three days later") against an absolute date;
- titles and forms of address against a character's actual rank;
- quantities and distances;
- what a character believed versus what was objectively true. A character's false belief stated as a lie or mistake is not a world contradiction.

### 5. Report

Use this structure for continuity mode:

```markdown
# 连续性检查

## 1. 检查范围与材料
- 章节 / 范围：
- 已提供材料：
- 无法检查的部分：

## 2. 已核对项目
| 领域 | 核对结果 | 依据 |
|---|---|---|
| 人物状态 | 一致 / 冲突 / 待确认 / 无法判断 | ... |

## 3. 已确认的冲突
1. **...** — 本章依据：「……」；对照来源：第 X 章 / 设定集「...」；差异：...；请作者确认哪一版为准。

## 4. 未解释但可能是有意保留的疑问
- ...

## 5. 材料不足，无法判断
- ...

## 6. 建议作者确认或补充
- ...
```

If no conflict is found, say so: "在已提供的材料范围内未发现已确认的冲突。" Do not imply that unprovided material is clean.

## Conflict protocol for supplied sources

If two supplied sources conflict:

1. Cite both with exact locations.
2. State the conflicting facts without choosing a side.
3. Explain what would resolve the conflict (author confirmation, a later chapter, an updated setting entry).
4. Ask the author which version is authoritative.
5. If the author confirms one, record that decision in the report and, when appropriate, in the review history.

Never silently "fix" one source to match the other. Never treat a lower-ranked source as automatically correct because it is more recent.

## Character knowledge

Knowledge contradictions deserve special care because they depend on scene-level presence and timing. For a suspected knowledge error, show:

- what the character does or says that presupposes the information;
- where the information was established and who was present;
- whether the character could have learned it between scenes;
- whether the text implies an off-page discovery.

If any of those links is missing, mark it "possible knowledge gap" rather than a confirmed contradiction. A character can also know a false thing; distinguish "the character believes X" from "the narrative establishes X as true."

## Continuity and unresolved mysteries

An unexplained item is not automatically a defect. Test:

- Does the text present it as a question (characters notice it, the narration signals uncertainty)?
- Is the detail isolated, or does it recur?
- Is the surrounding material otherwise consistent?
- Does the chapter depend on an explanation the reader cannot yet have?

If it reads as a planted question, note it as an open thread. If the chapter requires the reader to know a fact that has never been supplied and does not frame it as a mystery, call it an unexplained gap and explain the cost. If a higher-ranked source contradicts it, call it a confirmed conflict.

## Mode boundary

Continuity mode checks facts, not literary quality. Do not turn a continuity report into a general critique, and do not add dimension scores. If the author asks for both, produce the scored review and the continuity report as clearly separated sections; do not let continuity findings silently alter chapter scores.
