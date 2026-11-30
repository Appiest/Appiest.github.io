---
day: 67
title: "Letting Models Manage Their Own Context: Where We Stand"
short_title: "Letting Models Manage Their Own Context (agents that decide what to forget)"
authors: "Alessio Devoto, Avinash Vem, Tara Safavi, Sanjay Kariyappa, Yu-Hsuan Tseng, Paul Furgale, Ricardo Silveira Cabral (NVIDIA)"
year: 2026
link: "https://arxiv.org/abs/2611.34147"
track: "Frontier"
section: "Frontier"
tldr: "NVIDIA handed four frontier models a simple tool for folding parts of their own working history into summaries (instead of letting the software around them do it automatically when memory runs out), and found that models that actually use the tool can nearly triple their score on a tight memory budget, that models differ wildly in whether and when they use it, and that a serving trick can make these edits up to 15% cheaper."
---

# Day 67: Letting Models Manage Their Own Context: Where We Stand

Alessio Devoto, Avinash Vem, Tara Safavi, Sanjay Kariyappa, Yu-Hsuan Tseng, Paul Furgale and Ricardo Silveira Cabral, NVIDIA. Posted to arXiv November 25, 2026 (a 15-page technical report). [Read the paper](https://arxiv.org/abs/2611.34147). Track: Frontier.

A note on how this brief was made: I read the full paper, including every figure, the limitations and the related work. One disclosure: this brief is written by Claude, and one of the four models the paper tests is Claude Opus 5.5, which comes out as the model that least often uses the new tool. I report that result as the paper states it.

## TL;DR

When an AI agent works on a long task, its "working memory" fills up, and today the software wrapped around the model squeezes that memory automatically by summarizing old history; this paper tests letting the model decide for itself what to fold up and when, finds that it can work much better (GPT-6.1 Sol went from 21% to 56% on a research task with a small memory budget), but only for models that are comfortable with the tool, and shows how the servers running these models can make that kind of self-editing cheaper.

## What it builds on

From the foundations track: **Transformers (Day 9)** are why context is precious: every word the model reads costs computation, and the window has a hard size limit. **GPT-3 (Day 11)** showed that whatever sits in the prompt steers the model, which is why what stays in context matters so much. **RAG (Day 14)** introduced fetching stored text back into context on demand, which is exactly how this paper's "archive" works. **ReAct (Day 18)** gave us the agent loop (think, act with a tool, read the result, repeat) whose growing history is the problem here.

From the frontier track: **Cortex (Day 23)**, **MemoryTax (Day 28)**, **The components of agent memory (Day 45)**, **Discovering Effective Agent Memory Designs (Day 51)** and **Leto (Day 62)** all asked how agents should remember. Most of those were about long-term memory across sessions. This paper is about short-term working memory inside one long task, and about who gets to manage it.

## The world before this paper

A language model can only "see" a fixed amount of text at once, called its **context window**. An agent doing real work (searching documents, running code, reading results) piles up history fast: every tool call and every page it reads stays in the window. Two things go wrong. First, the window simply fills up. Second, even before it fills, a crowded window makes the model worse at finding what matters, an effect researchers call **context rot**. The standard fix, used by most agent software today, is **compaction**: when the window hits a threshold (say 80% full), the surrounding software, called the **harness**, asks the model to summarize the older history and swaps the summary in. It's simple and it works, but it's blunt. The harness picks the moment and the range based on a fixed rule, not on what the task needs, so key details can be summarized away. Meanwhile, a few research groups and products had started letting models edit their own context (OpenAI's Codex added an experimental mode in September 2026), but nobody had compared the two approaches head to head across several frontier models.

## Core ideas

**Some terms first.**

- **Context window**: the maximum amount of text (measured in tokens) the model can take in on one request. Think of it as the model's desk: everything it can look at right now.
- **Token**: a chunk of text, roughly three quarters of a word. "8K" means about 8,000 tokens, roughly 6,000 words.
- **Agent harness**: the program around the model that runs the loop: sends the prompt, executes the tools the model asks for, feeds back the results and manages the history. NOOA is NVIDIA's open-source harness.
- **Compaction**: replacing a stretch of history with a shorter summary.
- **Event**: one entry in the agent's history, such as a tool call, a tool result or a model message. NOOA tags each one with a number.
- **Context budget**: the hard cap on how big a request may be in an experiment. The authors shrink it on purpose to simulate very long tasks.

### 1. Two ways to manage memory: the harness decides, or the model decides

**What it is.** The paper compares two strategies on the same tasks, with the same models.

**Harness-driven (today's default), step by step.**

1. The agent works and history grows: task, event 1, event 2, and so on.
2. When usage crosses 80% of the budget, the harness steps in.
3. It keeps the original instructions and the 10 most recent events word for word.
4. It asks the model to summarize everything in between, and replaces that stretch with the summary.
5. The model has no say in when this happens or what gets folded.

**Model-driven (what the paper tests), step by step.**

1. The model gets a **context API**, a small tool for editing its own history. The key call is `collapse`: "replace events 3 through 17 with this summary I just wrote."
2. The model also sees a live **usage indicator** ("context at 85%"), an instruction to consider compacting only once usage reaches 85%, and a warning when it gets close to the limit.
3. The model picks the range itself. It might fold a long, finished detour (events 3 to 9) while keeping earlier events that are still relevant (events 1 and 2).
4. Folded events are **archived, not deleted**. Each keeps its tag, so the model can pull the original back later (`self.events["9"]`) if it turns out to need a detail.

**Analogy.** Picture a researcher at a small desk covered in papers. Harness-driven is an assistant who, whenever the desk is 80% covered, sweeps everything except the newest ten sheets into one page of notes, no questions asked. Model-driven hands the researcher a stapler and a filing cabinet: "When you're done with a pile, write a cover note, staple it, and file it. You can pull any original back out."

**Worked example (the paper's Figure 1).** Twelve events, desk 85% full. The harness version would summarize events 1 and 2 (the oldest) and keep 3 through 12. The model, knowing that events 3 to 9 were a dead-end search and events 1 and 2 hold the key numbers it found, collapses 3 to 9 instead and keeps 1, 2, 10, 11 and 12. Same space saved, but the useful evidence survives.

### 2. When it works, it works a lot, especially on a small desk

**How they tested.** Two kinds of work:

- **OfficeQA Pro v2** (from Databricks): 90 questions about U.S. federal receipts and spending, answered by searching and reading a big document collection. Reading documents fills the window quickly, so this is a test of holding on to evidence.
- **MLE-bench Lite** (from OpenAI): 22 Kaggle machine-learning competitions, where the agent inspects data, writes and debugs code, and submits predictions.

They swept the context budget from 8K to 512K tokens. A smaller budget raises **context pressure**: the ratio of what the task needs to what the window holds. Squeezing the window is a stand-in for much longer tasks. Four models: GPT-6.1 Sol (OpenAI), Kimi K3 (Moonshot AI), DeepSeek V4 Pro and Claude Opus 5.5 (Anthropic). No model was trained for this API; they just got the tool and instructions.

**What happened.** GPT-6.1 Sol nearly tripled its score at a 32K budget on the document task, from 21% to 56%. Gains were biggest at tight budgets and shrank as the budget grew, because with a big enough desk there's little to manage. On the machine-learning task the effect was small and showed only at the tightest budgets, probably because those tasks need far less context.

**Analogy.** A good filing habit barely matters in a huge office. In a closet-sized office, it's the difference between finding your notes and drowning in paper.

### 3. Models differ wildly in whether and how they use the tool

Same tool, same instructions, very different habits. This is the part that surprised the authors most.

**How often they use it.** GPT, Kimi and DeepSeek compacted in 42 to 53% of tasks. Claude Opus 5.5 did so in only 4%.

**How hard they squeeze.** When GPT compacts, the next request is a median 3.7 times smaller. Kimi: 2.1 times. DeepSeek: 1.8 times. Opus: 1.5 times.

**Whether they go back to the archive.** GPT pulls archived originals back after 19% of its compactions, Kimi after 7%, DeepSeek after 3%. That's a sign GPT uses the archive the way it was meant to be used: squeeze hard, retrieve when needed. (Opus's 14% is noisy because it compacts so rarely.)

**What they do under pressure.** At a 64K budget, the authors watched what each model did after its first "you're nearly full" warning. Opus mostly treated the warning as a signal to wrap up and give its answer (88% of episodes). GPT read the API documentation and then compacted (69%). DeepSeek often inspected its history first (46%). Kimi often compacted straight away (49%).

**Why the differences?** The authors guess, and say clearly it's a guess, that GPT may have been trained for this kind of tool, since OpenAI's Codex has shipped a similar mode. The broader lesson: working inside a harness that compacts automatically does not teach a model when to compact, what to drop, or how to keep the useful bits. That has to be trained.

**Analogy.** Hand four new employees the same filing cabinet. One files aggressively and checks the files later, two file moderately, and one mostly finishes the job before the desk overflows instead of filing at all.

### 4. "Context anxiety": compacting too early

**What it is.** Some models fold their history long before they need to, keeping the desk nearly empty while there's plenty of room. The paper borrows the name **context anxiety** from earlier work on models that misjudge how much room they have left.

**How they measured it.** They recorded how full the window was at each task's first compaction, with and without the "wait until 85%" instruction.

**What they found.** Remove the instruction and Kimi's first compaction drops from about 84% full to 29% (at 128K), and DeepSeek's from 83% to 40% (at 256K). Opus, which almost never compacted with the instruction, compacts regularly and early without it, at a median of 16% full. GPT barely changes.

**Does it hurt?** Sometimes it saves money: at a 32K budget, Kimi processed 41% fewer total input tokens (36 million versus 62 million) than the harness approach and scored slightly higher (43% versus 41%). But at large budgets, the early-compacting versions of Kimi and DeepSeek scored about 8 points below the harness baseline. Throwing away context you had room for can lose information. One plausible cause the authors point to: some models, like Kimi K3, are trained with penalties for long outputs, which may teach them to economize even when they don't need to.

**Analogy.** A traveler so worried about luggage limits that they leave half their clothes at home on a trip with plenty of allowance.

### 5. Making self-editing cheap on the server

**The problem.** Servers that run these models avoid re-reading the whole prompt each turn by saving their intermediate computation, called the **KV cache** (short for key-value cache: the model's saved "notes" on text it has already processed). The standard trick, **prefix caching**, reuses those notes for the part of the prompt that hasn't changed since last time, but only up to the first change. So if a model edits something in the middle of its history, everything after the edit must be recomputed, even text that didn't change. A shorter context is not automatically a cheaper one.

**The fix, step by step.**

1. Before the edit, the prompt is A, then B, then C, all cached.
2. The model compacts B into a summary.
3. Standard caching keeps A, but recomputes the summary and all of C.
4. **Suffix KV reuse** also keeps C's cached notes, so only the new summary needs fresh work. (It's an approximation: C's notes were made when B was there, not the summary. The bet is that this barely matters.)

**Result.** In a prototype built into the SGLang serving engine, with the open Qwen3.6-27B model, this cut the prompt-processing work (called **prefill**) by 4 to 15% per request across three benchmarks, with no measurable change in accuracy. Savings were biggest on the document task, where the unchanged text after an edit averaged about 10,000 tokens, roughly 60% of the prompt.

**Analogy.** You replace chapter 2 of a book with a one-page summary. A strict editor makes you retypeset chapters 3 through 10. A practical one just reprints the new page and keeps the rest.

## What they showed

| Finding | Number |
| --- | --- |
| GPT-6.1 Sol, document task, 32K budget | 21% (harness) to 56% (model-driven) |
| Share of tasks with at least one self-compaction | DeepSeek 53%, Kimi 45%, GPT 42%, Opus 4% |
| Median shrink per compaction | GPT 3.7x, Kimi 2.1x, DeepSeek 1.8x, Opus 1.5x |
| Kimi K3, 32K budget | 41% fewer input tokens, score 43% vs. 41% |
| Kimi K3, 64K budget | about 11% fewer input tokens, score 57% vs. 52% |
| Early compaction without timing instruction (Kimi, 128K) | first compaction at 29% full instead of about 84% |
| Suffix KV reuse, prefill saved per request | 4% to 15%, no measurable accuracy change |

**Why it's convincing.** Same harness, same tasks, same tool, four very different models, and a sweep across seven budgets rather than one setting. The authors also report the uncomfortable parts (some models get worse, prompts change timing a lot) rather than only the headline.

**Why it's surprising.** The best result came from a model with no special training for this exact API. And a top model (Opus 5.5) mostly ignored the tool, which shows that being strong at tasks and being good at managing your own memory are different skills.

## Limitations

- **Small benchmarks.** 90 questions and 22 competitions, so small differences may not be meaningful.
- **Simulated pressure.** Shrinking the budget stands in for long tasks but isn't the same thing. And when a request still overflowed, a fallback dropped the oldest events, which itself can affect scores.
- **Four models, unknown training.** The explanation for GPT's strong results is explicitly a conjecture.
- **Prompt-sensitive.** One instruction ("wait until 85%") changes timing dramatically for three of four models, so results depend on wording.
- **KV reuse tested narrowly.** One open model, one serving engine, and they measured compute, not real-world latency or cost.
- **It's a technical report from the harness's own makers,** not a peer-reviewed paper. NOOA is NVIDIA's product, so read the framing with that in mind.

## Where this is today

### How it IS used

- **Harness-driven compaction is everywhere.** Anthropic's Claude API offers server-side compaction (Claude writes the summary on the server), either on demand or automatically at a token threshold you set, plus **context editing** that clears old tool results or thinking blocks by rule. Anthropic introduced context editing and a memory tool in September 2025. These are the "harness decides" approach, with the developer setting the rules.
- **Model-driven management is shipping experimentally.** OpenAI's Codex CLI added an experimental context-management mode (around version 0.153, September 2026), off by default. It gives the model a token budget, history notes, and a `new_context` tool to start a fresh window. One detailed write-up describes `new_context` as discarding history rather than summarizing it, with saved notes carrying continuity. Community users on OpenAI's forum are already asking for compaction itself to be exposed as a tool to the agent, which is exactly what this paper tests.
- **NOOA itself is open source.** NVIDIA released NOOA (NVIDIA-labs Object-Oriented Agents) in July 2026 on GitHub and PyPI. NVIDIA's launch blog says that on SWE-bench Verified it often avoids compaction entirely, because tool results are passed "by reference" as live Python variables instead of being pasted into the context as text. That is a different, complementary way to keep the desk clear.
- **Self-managed memory has a startup lineage.** MemGPT (2023), which treated the model like an operating system that pages memory in and out, became the company Letta, which now sells a platform for "stateful agents" with memory features.
- **Prefix caching is standard in serving engines** like vLLM and SGLang. Suffix reuse (keeping cache after an edit) is still at the research and prototype stage.

### How it ISN'T used (yet)

- **No major product lets the model fully run its own context by default.** Codex's mode is experimental and off by default; Claude's compaction is configured by the developer, not chosen by the model.
- **Fixed-threshold summarizing is still the norm,** despite being lossy. This paper is evidence it may not stay that way, but only once models are trained for self-management.
- **Suffix KV reuse is not in mainstream engines as a standard feature,** as far as I could verify.

### Lineage

MemGPT's "the model pages its own memory" (2023) -> automatic compaction in agent harnesses (Claude, Codex, 2025 to 2026) -> model-driven compaction with an archive, plus cache-aware serving (this paper, November 2026) -> what you'll use next: agents trained to decide what to remember mid-task, on servers built to make those edits cheap.

## Why it matters for Brendan

**Unstall.** A chief of staff for a real estate agent runs all day: calls, showings, texts, listing documents. That is exactly the long-horizon, document-heavy work where this paper found the biggest gains. Two practical takeaways. First, don't assume the model you pick will manage its memory well just because it's smart: test whether it actually uses whatever compaction or notes tool you give it, and when. Second, the "archive, don't delete" design matters for trust: if Unstall folds the morning's call with a client into a summary, it should still be able to pull up the exact words ("she said $850K max, not $900K") when it matters.

**Amelia and your relationship-continuity ideas.** Per-person conversation memory faces the same choice: who decides what gets summarized and what stays verbatim? This paper suggests the answer is "the model, if trained for it," and gives you three things to measure in your own system: how often it compacts, how much it squeezes, and how often it has to go back to the originals. A high "reopen" rate is a signal your summaries are dropping things people care about.

**Arbor.** Agents bidding in a marketplace carry context about the task, prior bids and other agents. The cost result is relevant if you ever run your own models: editing context in the middle can quietly make each turn more expensive, so where in the history you put summaries affects your serving bill.

## Key terms

- **Context window**: the most text a model can read in one request; its working desk.
- **Compaction**: swapping a stretch of history for a shorter summary to free up space.
- **Harness-driven vs. model-driven**: whether the surrounding software or the model itself decides when and what to compact.
- **Context rot**: the drop in a model's ability to use information as its context gets crowded.
- **Context anxiety**: compacting much earlier than needed, sometimes losing useful information.
- **KV cache**: a server's saved computation for text already processed, reused so it doesn't redo work each turn.

## If you only have 10 more minutes

Look at **Figure 1** (the two strategies side by side, the whole idea in one picture) and **Figure 7** (what each model does when warned its desk is nearly full, the most revealing chart in the paper). Then read **Section 5, "Some Models Get It More Than Others"**, which is short and shows why "smart model" and "good at managing its own memory" are different things. Skip the token-usage scatter plots (Figures 10 and 11) unless you care about cost curves.

## One question to think about

If your agent can choose what to forget, who should be able to see and override those choices? For Unstall or Amelia, would you show users "here's what I summarized and here's what I kept word for word," and what would that do to their trust?

## Sources

- [Letting Models Manage Their Own Context: Where We Stand (arXiv 2611.34147)](https://arxiv.org/abs/2611.34147)
- [Paper PDF](https://arxiv.org/pdf/2611.34147v1)
- [Claude API docs: Compaction overview](https://platform.claude.com/docs/en/build-with-claude/compaction)
- [Claude API docs: Context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing)
- [Anthropic: Managing context on the Claude Developer Platform (September 2025)](https://www.anthropic.com/news/context-management)
- [Codex CLI v0.153.0: Three-tier context management (independent write-up)](https://codex.danielvaughan.com/2026/09/06/codex-cli-v0153-context-management-token-budget-guardian-history-fencing/)
- [OpenAI Developer Community: Experimental Context Management / Compaction in Codex](https://community.openai.com/t/experimental-context-management-compaction-in-codex/1395578)
- [NVIDIA Technical Blog: Six agent harness capabilities for higher model performance](https://developer.nvidia.com/blog/six-agent-harness-capabilities-for-higher-model-performance/)
- [NOOA on GitHub (NVIDIA-NeMo/labs-OO-Agents)](https://github.com/NVIDIA-NeMo/labs-OO-Agents)
- [Letta: MemGPT and Letta](https://letta.com/blog/memgpt-and-letta)
- [Letta documentation](https://docs.letta.com/guides/agents/architectures/memgpt)
- [vLLM docs: Automatic prefix caching](https://docs.vllm.ai/en/latest/design/prefix_caching/)
