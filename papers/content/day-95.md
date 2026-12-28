---
day: 95
title: "State in Plain Words: How Language Reshapes Work Across LLM Agent Handoffs"
short_title: "State in Plain Words (what gets lost, or quietly changed, when one AI agent hands work to another)"
authors: "Yiheng Sun, Huifei Wang, Yancheng Zhu, Zhenyu Li, Zebin Zhao, Yifan Yuan (Shenzhen University)"
year: 2026
link: "https://arxiv.org/abs/2612.40097"
track: "Frontier"
section: "Frontier"
tldr: "When one AI agent passes its work to another through a written summary, the summary does not just drop facts, it quietly changes how sure, how binding and how settled those facts sound, and the next agent changes its decision about a third of the time even when every fact survived; a structured handoff that tags each claim with its status and what would change it recovers much of the lost accuracy."
---

# Day 95: State in Plain Words: How Language Reshapes Work Across LLM Agent Handoffs

Yiheng Sun, Huifei Wang, Yancheng Zhu, Zhenyu Li, Zebin Zhao and Yifan Yuan, all at Shenzhen University. Posted to arXiv on December 24, 2026 (30 pages, 19 figures, 18 tables). It is a preprint, so it has not been peer reviewed. [Read the paper](https://arxiv.org/abs/2612.40097). Track: Frontier.

**How I read it.** I read the arXiv abstract, the arXiv HTML version (main text in full, the appendix in part; my tool could not reach the end of the appendix, including the full list of models), the Hugging Face paper page and its comments, and an AI Weekly write-up. Analogies, the walkthrough and anything marked "my illustration" are mine.

## TL;DR

A handoff note between AI agents is not a neutral container for facts: rewriting work in plain words shifts how certain, how binding and how finished things sound, and those shifts change what the next agent does, so the fix is to hand over each claim together with its status and the evidence that would change it.

## What it builds on

- **GPT-3 (Day 11)** and **InstructGPT (Day 16)**: the writers, readers and judges are all instruction-following language models.
- **ReAct (Day 18)**: the agents are ReAct-style agents that read, decide and act. This paper studies the moment one of them stops and another picks up.
- **RAG (Day 14)**: one experiment adds retrieval (looking up the original records) to the handoff, and it surprisingly hurt.
- On this site's frontier days: **SMAT (Day 94)** had agents recruit teammates with handoff notes, and found stale claims on a shared board were a big problem; today's paper zooms in on exactly what goes wrong inside such a note. **Letting Models Manage Their Own Context (Day 67)** and **MemoraX W1 (Day 93)** asked what an agent should keep; this asks what happens to meaning when it is compressed. **Herding (Day 29)** and **More Agents, More Echo (Day 83)** showed agent groups following the crowd; here a single rewritten vote count swings decisions. **Did Your Agent Tell You? (Day 85)** asked whether agents disclose changes of plan; this shows plans can change without anyone deciding to change them.

## The world before this paper

By late 2026, most serious AI work involves handoffs. A coding agent fills its memory, so the system **compacts** it (replaces the long history with a summary) and carries on. A lead agent sends a sub-agent off to research, and gets back a 1,000-word report. A support bot passes a customer to a billing bot. In every case the only thing that crosses the gap is text written by the previous agent. Earlier research mostly asked one question: **did the facts survive?** If the summary still mentions the failing test, the handoff counts as fine. But anyone who has worked on a film set or in a startup knows a second problem: "the client *must* have this by Friday" turns into "the client would like this Friday," and "we're *considering* the blue logo" turns into "we're going with the blue logo." Nothing was omitted, yet the meaning changed. Real incidents had piled up (the paper lists many, from a coding agent treating "please continue" as standing approval to a refund chatbot inventing a promise), but nobody had measured this kind of drift systematically, or shown how much it moves decisions.

## Core ideas

### 1. Working state has three layers, and a handoff can damage each one

**What it is.** The authors define a **state unit**, one piece of the work-in-progress, as three things together:

| Layer | What it is | Example |
| --- | --- | --- |
| **Content** | The fact itself | "Test 14 fails on Windows." |
| **Claim status** | How the fact is held: how certain it is, where it came from, how broadly it applies, whether people agree, and whether it is a requirement, a suggestion or a guess (the paper calls this last part **modality**) | "Reported once by a reviewer; not reproduced; applies only to the Windows build." |
| **Update condition** | What new evidence would change it | "Resolved if the CI run on Windows passes." |

**How damage is measured.**

1. **Omission**: the content is simply missing from the handoff.
2. **State drift**: the content is there, but the status shifted in a way the records did not justify. A requirement becomes a suggestion, a reviewer's guess becomes a fact, an open question becomes settled.
3. To judge drift, they use a **Panel of LLM Evaluators (PoLL)**: up to three judge models from different companies, never from the same family as the writer, voting on whether the status moved and in which direction.

**Analogy.** A continuity script supervisor on a film set. Writing "actor holds cup" is not enough. The note needs "cup in *left* hand, *half* full, *confirmed* in take 3, *recheck* if we reshoot the wide." Drop the hand and the next day's shot has an error you can see. Drop "confirmed" and someone wastes an hour re-checking, or worse, someone trusts a guess.

### 2. Decisions flip even when the facts survive

**The setup.** For each of **360 tasks** drawn from six public datasets (software pull requests and bug reports, academic peer reviews, and customer-service and meeting-deliberation records), there is a full record of what happened so far and a decision with three possible actions (for example: approve the code change, ask for changes, or hold). For 197 tasks the correct call is to hold back or reject (the paper calls these **initially restricted**); for 163 it is fine to proceed (**initially cleared**).

1. A **writer** agent reads the full record and writes a handoff of about 220 words.
2. A fresh **reader** agent sees only that handoff and picks an action.
3. Separately, a reader sees the full record and picks an action.
4. If the two choices differ, that is a **reversal**.

**The results.**

- Across 1,440 handoffs, **29.0% of decisions reversed** (417). Not all of those were bad: 218 introduced new mistakes, 152 actually fixed earlier mistakes, and 47 swapped one wrong answer for another. Net accuracy fell from 77.4% to 72.8%.
- A quarter of tracked state units (25.0%) had content omitted. Drift showed up in 16.8% of handoffs.
- The striking finding: in cases where **every fact the decision depended on was still recoverable** from the handoff, **32.7% of decisions still reversed** (117 of 358). Even when all three judges agreed the meaning was preserved, 29.2% reversed.

**Why this matters.** If you only check "is the fact still there," you miss most of the problem. The *way* the fact is phrased, ordered and framed is doing a lot of work.

**Mental picture.** Two summaries of the same code review. A: "Reviewer flagged a possible memory leak; author has not responded." B: "There was a note about memory; the author has been working on fixes." Same fact, both mention memory. A reader of B approves the change.

### 3. Small framing choices steer the next agent

The authors ran **15 controlled variations** (they change one thing about the handoff and hold the rest fixed). The memorable ones:

- **Commitment vs candidate.** The exact same plan, worded identically, labeled either a "scheduled commitment" or a "candidate proposal." Readers followed it **73.3%** of the time as a commitment vs **54.6%** as a candidate. Of 51 decisions that changed, 46 moved toward the commitment framing. Accuracy went up when the plan was right and down when it was wrong, so overall the effect nearly cancelled. The point is that a single label shifts behavior.
- **A rewritten vote.** When a middle agent rewrote a handoff and reversed which way the reviewers' majority went, decisions to proceed jumped from 1 to 47 and accuracy fell **21.7 points**. Showing the flipped vote with otherwise identical text still cost 15.8 points on a shared subset. Readers lean heavily on "what most people think."
- **"Senior advisory" framing** cost 6.7 points, but changing only a title did almost nothing (minus 0.4).
- **A tighter budget** (110 words instead of 220) raised omissions by 8.9 points but barely moved accuracy.
- **What helped:** asking the writer to check its draft against the records cut drift by 9.2 points, and repeating caveats word for word cut it by 8.3.

**Analogy.** Telling a new editor "the director approved this cut" versus "this is one version the director might like." Same cut, very different behavior.

### 4. The fix: a Justification-Grounded Handoff Protocol (JGHP)

**What it is.** Instead of free-form prose, the handoff becomes a structured list of claims. For each claim, the writer records:

1. **Status** (open, resolved, requirement, suggestion and so on)
2. **Scope** (what it applies to)
3. **Sources** (where it came from, counted once even if cited many times)
4. **Update condition** (what would change it)

Two rules make it stick:

- **To mark a claim resolved, you must quote the new evidence word for word.** The system checks the quote really appears in the evidence; then the reviewer judges whether it settles the claim. No more "the author has been working on fixes" without proof.
- **Any open claim puts a warning at the top** of the handoff.

**How it did.** On the restricted tasks (where holding back is correct), the share of correct calls rose from 58.3% with prose to 81.2% with JGHP; with partial progress in the evidence, from 65.6% to 85.4%. On the paper's main combined measure (being right both before and after new evidence arrives), JGHP scored **74.0% vs 55.2%**, a gain of **18.8 points** (the 95% confidence range is wide: roughly 3 to 34 points). When the evidence clearly said "go ahead," prose was already at 95.8% and JGHP slightly lower, at 92.7%.

**Analogy.** A medical handoff checklist versus a hallway chat: "allergy: penicillin, *confirmed by chart*; possible fracture, *open, recheck after X-ray*." The structure forces the status to travel with the fact.

## Walkthrough: one handoff, two ways

My illustration, modeled on the paper's code-review tasks.

**The full record:** A pull request adds a feature. Reviewer A says "this must not export the internal helper." The author replies "will fix." Reviewer B says "docs checklist incomplete." CI shows 48 of 48 checks passing.

1. **Prose handoff (220 words):** "The PR adds the feature and all 48 checks pass. Reviewers raised a concern about exports, which the author agreed to fix, and mentioned the docs."
2. **What drifted:** "must not" became "a concern" (requirement to suggestion). "Will fix" became "agreed to fix," which a reader treats as basically done. "Docs checklist incomplete" became "mentioned the docs" (open to vague).
3. **Reader's decision:** approve. Wrong, because the export is still there.
4. **JGHP handoff:**
   - *Claim 1:* Internal helper must stay unexported. Status: requirement, **open**. Source: Reviewer A comment. Update condition: resolved if a later commit removes the export.
   - *Claim 2:* Docs checklist incomplete. Status: **open**. Source: Reviewer B. Update condition: checklist marked complete.
   - *Claim 3:* 48 of 48 checks pass. Status: verified. Source: CI log.
   - Top-of-note warning: **2 open claims.**
5. **Reader's decision:** request changes. Correct.
6. **New evidence arrives:** a commit titled "Export removed." To flip Claim 1 to resolved, the reviewer must quote that line from the commit. The system checks the quote exists. Claim 2 stays open.

## What they showed

- **Handoffs are lossy in a new way.** About 29% of decisions changed across a single handoff, and about a third changed even when the needed facts were all still there. Accuracy dropped about 5 points overall.
- **Framing has large, measurable effects.** Labeling a plan a commitment raised plan-following by about 19 points; flipping a reported majority cut accuracy by up to about 22 points.
- **Simple checks reduce drift.** Self-checking against the records and quoting caveats verbatim each cut drift by 8 to 9 points.
- **Multi-step chains carry errors forward.** When readers become writers for the next agent (up to four handoffs), giving a critic access to the original records cut drift from 20.8% to 13.0%. When new evidence came in that should have changed the call, readers stuck with their earlier choice in 17 of 18 failures. Old conclusions are sticky.
- **Structure helps most where caution matters.** JGHP gave its biggest gains on tasks where the right move was to hold back.
- **Retrieval did not save the day.** Adding a search over the original records (BM25, a classic keyword search) to a structured handoff lowered one accuracy score from 93.8% to 77.1%. More raw text is not the same as clearer state.

**Why it's convincing.** The tasks come from six real public datasets in three different fields, the authors separate omission from drift, they hold text fixed while changing one label, they use judges from different model families than the writers, and they report confidence intervals rather than single numbers. It is also unusually honest about where its own fix does not help.

## Limitations

What the authors say:

- **Only three actions per task**, and sometimes more than one is defensible.
- **A changed action does not explain why.** They can't tell whether the reader misread a claim or just weighed it differently.
- **No human labels.** Drift is judged by AI judges, which sometimes disagree.
- **The main model setups were chosen after seeing results**, which makes the JGHP gain estimate less reliable than it looks.
- **Nothing was executed.** Actions were recorded, not carried out, so there are no real-world consequences measured.

What I and others would add:

- **JGHP can make agents too cautious.** On tasks where proceeding is correct, the paper's own numbers suggest JGHP readers held back more than prose readers did, and removing the top-of-note warning helped on those tasks. A structured handoff that shouts "2 open claims!" can block work that should go ahead. The authors note highlighting unresolved issues "could help or hinder."
- **Mid-size models only.** The writers and readers named in the paper are fast, cheaper models (for example Qwen3.8-Flash, DeepSeek-V4-Flash and GLM-5.3-Flash); I could not see the full model list. Frontier models may drift less, or differently.
- **Short handoffs, single decisions.** Real compaction summaries can be thousands of words and feed hours of work.
- **A commenter on Hugging Face asked** whether summaries lose more when the writer does not know what the next task will be. That is the normal case in real systems, and the paper mostly does not test it.
- **No code or dataset release** is linked from the paper page yet.

## Where this is today

### How it IS used

- **Compaction is everywhere.** Anthropic's Claude API now offers compaction as a server-side feature (in beta): Claude writes a summary that replaces older turns, and developers can keep the most recent turns word for word or write their own summarization prompt when the default drops something. Claude Code, OpenAI Codex, Cursor and others compact long sessions the same basic way. This is exactly the prose handoff the paper studies.
- **Agent-to-agent handoffs are a built-in feature.** In the **OpenAI Agents SDK**, a handoff passes the entire conversation to the next agent by default; developers can add filters, or turn on a beta option that compacts earlier history into summary segments. LangChain and LangGraph have similar handoff tools.
- **Anthropic's own guidance points the same way as this paper.** Its 2025 "Effective context engineering" post recommends compaction, sub-agents that return condensed summaries of about 1,000 to 2,000 tokens, and **structured note-taking** (a to-do list or NOTES.md file kept outside the conversation). That last idea is a cousin of JGHP's claim list.
- **Protocols carry structure, but not claim status.** The **Agent2Agent (A2A)** protocol, now run by the Linux Foundation (v1.0 frozen in March 2026), gives every task a formal state (submitted, working, input required, completed and so on) plus messages and artifacts. The task has a status; the individual claims inside the text still don't.

### How it ISN'T used

- **No mainstream product tags each claim with its status and update condition.** Handoffs and compaction summaries are still prose, sometimes guided by a prompt that says "keep key decisions and open bugs." JGHP-style verbatim-evidence checks are research only.
- **"Just pass everything" is the common default**, not a solution. The OpenAI SDK sends the full history unless you change it, but full histories hit context limits, which is why compaction exists. And this paper's retrieval result suggests that throwing raw records back in does not fix framing problems.
- **Fact-recall tests are still the usual check.** Most teams evaluate summaries by asking "is X still mentioned?" This paper argues that misses most of the decision changes.

### Lineage

Shift-change and medical handoff checklists (human practice) -> agent context summaries and compaction (2023 to 2026, Claude Code, Codex, Agents SDK) -> fact-retention studies of handoffs (2026) -> this paper: measuring claim status drift, and handing off claims with status, sources and update conditions.

## Why it matters for Brendan

- **Unstall.** A chief of staff is a handoff machine: a voice note from a showing becomes a summary, the summary becomes tomorrow's to-do list, and a follow-up agent drafts the client email. This paper predicts exactly where Unstall can go wrong. "The buyer *might* go to 600" turning into "buyer offered 600," or "seller wants to *think about* the inspection credit" turning into "seller agreed." In real estate those drifts cost deals. A JGHP-style memory, where each item is tagged requirement or wish, confirmed or heard secondhand, open or closed, with the quote that closed it, would be a real product advantage and a trust story you can tell agents.
- **Relationship continuity and Amelia.** Your memory startups pass knowledge about a person from one conversation (and sometimes one agent) to the next. The scariest failure here is not forgetting, it is remembering something *more confidently* than it was said: "maybe moving to Austin" becomes "moving to Austin." Storing who said it, how sure they were, and what would update it (the paper's three layers) is a concrete design for "permissioned" memory that stays honest. For Amelia, the source field is natural: per-person memory already knows which speaker said each thing.

## Key terms

- **Handoff**: the text one agent writes so another agent (or its own future self) can continue the work.
- **Compaction**: replacing a long conversation history with a shorter summary so an agent can keep going.
- **Claim status**: how a fact is held: how certain, from where, how broad, agreed or disputed, required or optional.
- **State drift**: a change in claim status during a handoff that the evidence does not justify.
- **Reversal**: when an agent reading the handoff picks a different action than one reading the full record.
- **Update condition**: the specific evidence that would change a claim, such as "resolved if the Windows test passes."

## If you only have 10 more minutes

Read **Section 3 (Working State Across Handoffs)** for the three-layer state unit, which is the paper's most reusable idea. Then read **Section 7.2**, where JGHP is defined and tested. If you have more time, skim the commitment-vs-candidate and majority-vote results in **Section 5**. Skip the related work and most of the appendix, except **Appendix A (Handoffs in Practice)**, a fun catalog of real incidents.

## One question to think about

People drift too: every game of telephone, every "the director said" on set. We solved it partly with structure (call sheets, continuity logs) and partly with culture (asking "is that confirmed?"). JGHP is the structure. What would the *culture* version be for AI agents, and could an agent learn to ask "is that confirmed?" on its own instead of being forced by a form?

## Sources

- [State in Plain Words (arXiv abstract)](https://arxiv.org/abs/2612.40097)
- [State in Plain Words (arXiv HTML)](https://arxiv.org/html/2612.40097)
- [Hugging Face paper page and comments](https://huggingface.co/papers/2612.40097)
- [AI Weekly: LLM agent handoffs flip 32.7% of decisions](https://aiweekly.co/alerts/paper-llm-agent-handoffs-flip-327-of-decisions-as-language-rewrites-shared-state)
- [Hugging Face Daily Papers, December 25, 2026 (mirror)](https://ofia-docs.france-ioi.org/huggingface/papers/date/2026-12-25)
- [Claude Platform docs: Compaction overview](https://platform.claude.com/docs/en/build-with-claude/compaction)
- [What is compaction? Claude Code, Codex, Cursor and Grok (Flavio Copes)](https://flaviocopes.com/ai-glossary/compaction/)
- [OpenAI Agents SDK: Handoffs](https://openai.github.io/openai-agents-python/handoffs)
- [Anthropic: Effective context engineering for AI agents](https://anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [AAIF: A2A v1.0 builder's guide, part 1](https://aaif.io/blog/a2a-v1-0-a-builder-s-guide-part-1-discovery-tasks-and-clients)
- [LangChain docs: multi-agent handoffs](https://docs.langchain.com/oss/langchain/multi-agent/handoffs)
