---
day: 84
title: "What Matters Right Now? Unpacking Attention Misalignment in Multi-Turn Human-AI Interaction"
short_title: "What Matters Right Now? (AI replies bury the one line you needed)"
authors: "Yang Liu, Bo Wang, Enxi Wang, Luozhijie Jin, Yuqian Yao, Yikai Zhang, Xiaojie Li, Jianhan Liao, Yuchen Ni, Fengye Yuan, Xinchi Chen, Yining Zheng, Xipeng Qiu (Fudan University, Shanghai Innovation Institute, Beijing Normal University)"
year: 2026
link: "https://arxiv.org/abs/2612.11568"
track: "Frontier"
section: "Frontier"
tldr: "In real conversations with AI assistants, almost half the time the user only reacts to a line in the middle of the reply and ignores everything after it, today's best models can predict which line that is less than half the time, and simply moving the right line to the top (without changing a word) restores lost task success and cuts back-and-forth turns by up to 42%."
---

# Day 84: What Matters Right Now? Unpacking Attention Misalignment in Multi-Turn Human-AI Interaction

Yang Liu, Bo Wang, Enxi Wang, Luozhijie Jin, Yuqian Yao, Yikai Zhang, Xiaojie Li, Jianhan Liao, Yuchen Ni, Fengye Yuan, Xinchi Chen, Yining Zheng and Xipeng Qiu, from Fudan University (Xipeng Qiu's lab, known for the MOSS models), the Shanghai Innovation Institute and Beijing Normal University. Posted to arXiv in December 2026 and the second most upvoted paper on Hugging Face Daily Papers on December 17. [Read the paper](https://arxiv.org/abs/2612.11568). Track: Frontier.

A note on this brief: I read the main paper and most of the appendix. The "kitchen renovation" example and the analogies are mine. Every number is the paper's. A few figure values (the exact curve in the front-loading figure) were not readable in the text version, so I report what the authors state in words for those.

## TL;DR

AI assistants answer the question but bury the part you actually care about right now; this paper measures how often that happens, shows that even top models can't tell which part that is, and proves that just putting the right sentence first fixes a surprising amount of the damage.

## What it builds on

- **Attention Is All You Need (Day 9) and GPT-3 (Day 11)**: every assistant tested is a Transformer language model. (Note: the paper's "attention" means *human* attention, where a person's eyes and mind land. It is not the Transformer's attention mechanism.)
- **InstructGPT / RLHF (Day 16)**: assistants are tuned to produce answers people rate highly in isolation. This paper argues that "rated well when read in full" is not the same as "useful when skimmed mid-task."
- **ReAct (Day 18)**: most of the data comes from coding agents that reason, run tools and then report back, which is exactly where long reports pile up.
- Recent frontier days: **Measuring AI Agents as Teammates (Day 41)** asked how good agents are as collaborators. **Letting Models Manage Their Own Context (Day 67)** looked at what a model keeps in *its* head. Today's paper flips that around: what fits in the *human's* head.

## The world before this paper

Researchers already knew assistants get worse over long conversations. A well known ICLR 2026 paper, "LLMs Get Lost In Multi-Turn Conversation" (Laban and colleagues at Microsoft and Salesforce), found an average 39% drop when a task is spread over several turns instead of given all at once. But almost all of this work quietly assumed something false: that the human reads every reply from top to bottom. Real people skim. They read until they hit the thing they needed (or the thing that's wrong), and then they type. Nobody had measured where in a reply people actually stop paying attention, whether models can predict it, or whether it matters for getting the task done. Personalization and memory systems tried to help by remembering a user's long-term goals and preferences, but those capture who you are over weeks, not what you care about in the next ten seconds.

## Core ideas

### 1. "Explicit focus": reading a reply backwards from the user's next message

**What it is.** The authors needed a way to know which part of a reply a person actually paid attention to, at scale, without eye trackers. Their trick: look at what the person said *next*. If an assistant's reply has 20 lines and the user's next message says "wait, why did you delete the config file?", then the user's focus was the line about deleting the config file. They call this the **explicit focus**: the lines of the reply that the user's next message clearly responds to.

**How it works, step by step.**

1. Split each assistant reply into lines (a line is a sentence, bullet or code chunk).
2. Look at the user's next message.
3. Have a strong language model (Kimi K3.1 Pro) mark which lines that next message refers to. Run it twice and keep only turns where the two runs agree.
4. Check against humans: on a 262-turn sample, the model's labels agreed with human labelers 79.6% of the time (83.9% when you only ask whether the chosen lines overlap).

**The data.** They gathered 9,295 real multi-turn sessions from 21 open datasets, cleaned them into 76,758 turns, and kept 40,375 turns where the focus could be pinned down. Most (38,438) come from **SWE-chat**, real conversations between programmers and coding agents. The rest are spreadsheet, agent and general-chat sessions.

**Analogy.** It's like figuring out which part of a lecture a student listened to by looking at the question they raised their hand to ask. You never see inside their head, but the question tells you where they were.

### 2. The headline discovery: almost half the time, focus ends in the middle

**Two kinds of turns.** If the user's focus includes the *last* line of the reply, the paper calls it a **terminal** turn (the user read to the end, or at least responded to the end). If the focus stops somewhere earlier, it's a **non-terminal** turn. Everything after the last focused line is the **tail**.

**What they found.**

- **46.34% of turns are non-terminal.** Nearly half the time, what the user reacts to is somewhere in the middle, on average 57.5% of the way down the reply.
- Focus is narrow: 87.2% of turns focus on a **single line**. On average, 1.23 lines out of the whole reply.
- The *kind* of message changes. In terminal turns, only 10.8% of user replies are clarifications, error reports or corrections. In non-terminal turns, that jumps to **46.2%**. In plain terms: when someone stops reading mid-reply, it's usually because they spotted something wrong or confusing.
- **The tail is mostly filler.** In an audit of 1,000 non-terminal turns, 64.9% of tail lines added no new information at all: recaps, summaries, re-explanations and polite sign-offs ("Let me know if you'd like me to..."). And when the tail *did* contain something new, users picked it up on their own in only **0.8%** of turns. More often, the AI had to bring it up again later.

**My example: the kitchen renovation.** You ask an AI contractor assistant, "Is the permit approved?" It replies with 15 lines: a recap of the project, a list of three cabinet options, a note on tile lead times, and, on line 9, "The permit was rejected because the electrical plan is missing a GFCI outlet." Then a summary and an offer to help. You read to line 9, stop, and type "Rejected? Why didn't you lead with that?" Lines 10 to 15 were never read. That's a non-terminal turn, the focus is one line, and the tail is filler.

**Analogy.** Journalists have known this for a century: the **inverted pyramid**, where the most important fact goes in the first sentence because readers drop off as they go. Government web-writing guides teach the same rule. This paper shows AI assistants mostly don't follow it.

### 3. User Attention Prediction: can a model guess what you'll look at?

**What it is.** The authors turn the discovery into a test, the **User Attention Prediction** task. Give a model the conversation so far plus the assistant's latest reply, and ask it to rank the reply's lines by how likely the user is to focus on each one.

**How it's scored.** The main score is **Hit@1**: is the model's number-one pick actually in the user's focus? (They also report a few related ranking scores.)

**The results are humbling.**

- The best overall Hit@1 was 43.7% (Claude-Opus-5.5), with GPT-6.1-Sol close behind at 43.2%. Other strong models (GLM-5.3, Qwen3.8, DeepSeek V4) were in the 33 to 38% range.
- A dumb rule, **"always pick the last line,"** scored 54.6% overall, beating every model. But it scores **0%** on non-terminal turns, by definition. So the models aren't even good at the easy case, and the hard case is hard for everyone: the best non-terminal score was 45.7% (GPT-6.1-Sol).
- Being smarter in general doesn't help much here. On terminal turns, general capability correlates strongly with prediction skill. On non-terminal turns, the correlation is much weaker.
- **Source-order inertia.** When asked to rank lines, many models just list them top to bottom in the order they appear, as if position equals importance. The paper measures how often a model's ranking is strictly in document order: 15.1% for Claude-Opus-5.5, 27.8% for GPT-6.1-Sol, but 85 to 98% for several open models. Those models basically aren't ranking at all.

**Analogy.** It's like asking a speechwriter to highlight the one sentence the audience will remember. Most just highlight the opening line, or highlight nothing in particular.

### 4. Does it actually matter? Simulated users who only skim

**What it is.** Maybe people skim and it's fine. To test that, the authors built **simulated users**: a language model plays the human, but it only sees the first part (a **prefix**) of each assistant reply, as if it stopped reading. The assistant still sees everything. Then they measure whether the task still gets done.

**The tests.** **τ²-Bench Telecom** (an AI customer-support agent helping a simulated customer fix a phone or account problem, where both sides must take actions) and **CollabLLM** (multi-turn collaboration on math, code and document editing).

**The results.**

- On the telecom task, success falls from **60.5%** with full reading to **14.0%** when the user effectively sees nothing of the replies, and the number of assistant turns more than doubles, from about 13 to about 30. Even keeping 20% of each reply, success is 51.1% and turns jump to 26.
- On CollabLLM, the damage is smaller but real: math drops by about 9 to 11.5 points, code by about 4 to 5.
- So limited attention costs real task success and, even more clearly, costs **time**: more turns of "wait, what?"

### 5. The fix: front-loading, with no new words

**What it is.** The simplest possible intervention. Take the assistant's reply, predict which lines the user will focus on, and **move those lines to the top**. Same words, same length, same tool calls. Only the order changes. The authors call this **focus-aware front-loading**.

**How it works, step by step.**

1. The assistant writes its reply as usual.
2. A predictor (one of the models from Idea 3) ranks the lines.
3. The top-ranked lines are moved to the front.
4. The skimming user (who reads only the first 40%) now sees the important part.

**What happened.**

- With **accurate** predictors, success climbs back "toward full-attention levels" and conversations need **up to 42% fewer turns**.
- With **inaccurate** predictors (simple rules, random order, or predictors that flag too many lines), success drops *below* doing nothing. Shuffling the wrong thing to the top is worse than leaving it alone.

That second point is the real lesson: front-loading is only as good as your guess about what matters right now.

### 6. What didn't work: memory, personas and fine-tuning

The authors tried the obvious fixes, and they mostly failed:

- **Memory and personalization.** They plugged in 12 user-profile and memory frameworks of the kind used in today's personalized assistants (the paper's related work discusses systems like Mem0, PersonaMem and LoCoMo). On non-terminal turns, these moved prediction by at most about **1.5 points**. Reason: they remember long-term goals and preferences, but "what matters right now" depends on what just happened.
- **Prompting tricks.** Telling the model the user's overall intent, or having it role-play the user, barely helped.
- **Fine-tuning.** Training an 8-billion-parameter model specifically on non-terminal turns lifted its non-terminal Hit@1 to about 52%, better than any big model. But it cheated: it learned position shortcuts (it got much worse on terminal turns, around 30%), and it **completely forgot how to use tools** (tool-call rate fell to zero, and its success as an agent on τ²-Bench fell from about 21% to 8%). A narrow skill bought at the price of general usefulness.

## What they showed

In short:

- Real users react to a single mid-reply line in nearly half of turns, and those are mostly moments of confusion or correction.
- Two-thirds of what comes after that point is filler, and users almost never act on anything new hidden there.
- No current model, open or closed, can reliably predict the focus line, and general intelligence doesn't fix it.
- Skimming users drag down task success (60.5% to 14.0% in the extreme) and double the number of turns.
- Reordering alone, if the prediction is accurate, recovers most of the loss and cuts turns by up to 42%.
- Memory frameworks, prompting and naive fine-tuning don't solve it.

Why it's convincing: the data is real conversations, not made-up ones, at a large scale (40,000+ turns). Why it's surprising: the single most powerful lever they found involves no new intelligence at all. Just ordering.

## Limitations

- **Focus is inferred, not observed.** The labels come from what users typed next. A user might read the whole reply and only comment on one line. No eye-tracking was used.
- **Labels come from an AI.** Agreement with humans is about 80%, good but not perfect.
- **Heavily skewed to coding.** About 95% of turns come from SWE-chat. Programmers reviewing an agent's work may skim differently than, say, a real estate agent talking to a voice assistant.
- **Simulated users.** The "skimming user" experiments use an AI playing the human, with a fixed reading cutoff. Real people's attention is messier.
- **Unanchored turns were dropped.** Turns where the next message didn't clearly refer to anything (for example, "ok, now do X") were excluded, so the benchmark only covers cases where focus is visible.
- **No production-ready predictor.** The paper shows *that* front-loading works with a good predictor. It doesn't deliver one that is both accurate and keeps the model's other skills intact.
- Small inconsistency: the abstract says top models score "below 46%" while the introduction says "below 47%."

## Where this is today

### How it IS used

- **The principle is old and everywhere in human writing.** The inverted pyramid (most important fact first) is standard in journalism and in government web style guides such as the Australian Government Style Manual, which tells writers to lead with the main idea because reader attention wanes down a page. This paper is the first big measurement showing AI replies need the same discipline.
- **Length controls in AI products.** OpenAI's API added a `verbosity` setting with GPT-5 (low, medium, high) that lets developers ask for terser or more expansive answers. That's a blunt cousin of this paper's idea: it controls *how much* is said, not *what goes first*.
- **Multi-turn evaluation is now a field.** The "Lost in Conversation" benchmark (ICLR 2026) and the τ²-Bench and CollabLLM tests used here are how labs now check whether assistants hold up over a long back-and-forth. This paper adds a new axis to that evaluation: the human's limited attention.
- **The code and benchmark** are linked from the paper (github.com/Linxi000/attention-misalignment). I could not open the repository to confirm what has been released yet.

### How it ISN'T used

- I found no shipped product that predicts your focus line and reorders the reply. That is still research.
- Memory and personalization layers (such as Mem0, which the paper cites) are built to remember who a user is, but this paper suggests they are the wrong tool for "what matters this second."
- Simply making answers shorter isn't the answer either: the paper's point is that the important line must be *first*, and that a wrong guess is worse than none.

### Lineage

Inverted pyramid in journalism -> "write for skimmers" web guidelines -> RLHF assistants that write long, complete answers -> multi-turn benchmarks (Lost in Conversation, τ²-Bench) -> this paper: predict the user's focus and front-load it.

## Why it matters for Brendan

- **Unstall (voice-first chief of staff for real estate agents).** Voice is the extreme version of this paper's skimming user: a listener can't scroll back, and an agent driving between showings will tune out after the first sentence. The paper's findings translate directly: lead with the one thing that changed ("The Hendersons countered at 612"), put recaps and offers to help last or cut them, and treat "wait, what?" follow-ups as a signal that the order was wrong. The paper's warning also applies: a *wrong* guess about what to lead with is worse than no reordering, so Unstall's "what matters right now" logic deserves real testing.
- **Amelia (per-person conversation memory) and the relationship-continuity startups.** The paper found that long-term memory barely helps predict immediate focus. That's a useful design split: memory tells you who the person is and what they care about over months; a separate, short-term signal (what they just asked, what just went wrong) decides what to say first. A product that keeps both, and keeps them separate, is closer to how a great human assistant works.
- **Arbor (agent marketplace).** When an agent reports an auction outcome to its human, the same rule applies: the result and any required decision should be line one, not line nine.

## Key terms

- **Explicit focus**: the lines of an AI reply that the user's next message clearly responds to.
- **Terminal / non-terminal turn**: whether the user's focus reaches the last line of the reply (terminal) or stops in the middle (non-terminal).
- **Tail**: everything in a reply after the last line the user focused on; mostly recaps and sign-offs.
- **Hit@1**: the share of times a model's top-ranked guess is actually in the user's focus.
- **Source-order inertia**: a model's habit of ranking lines in the order they appear rather than by importance.
- **Front-loading**: moving the predicted focus lines to the top of a reply without changing any wording.

## If you only have 10 more minutes

Read **Section 3 (the analysis of where focus lands)**, especially the tail-content audit; it's the most eye-opening part and easy to follow. Then look at **Figure 5 and Section 5.1 (front-loading)** for the fix. Skip the metric definitions and the fine-tuning tables in the appendix unless you plan to train a predictor yourself.

## One question to think about

If the right line goes first and most of the rest is filler, should an assistant ever send the rest at all, or should it hold it back and offer it only when asked, and how would a voice product like Unstall signal "there's more if you want it" without becoming the filler itself?

## Sources

- [What Matters Right Now? Unpacking Attention Misalignment in Multi-Turn Human-AI Interaction (arXiv)](https://arxiv.org/abs/2612.11568)
- [Paper PDF](https://arxiv.org/pdf/2612.11568)
- [Hugging Face Daily Papers](https://huggingface.co/papers)
- [LLMs Get Lost In Multi-Turn Conversation (ICLR 2026)](https://iclr.cc/virtual/2026/oral/10009147)
- [GPT-5 New Params and Tools: verbosity (OpenAI Cookbook)](https://developers.openai.com/cookbook/examples/gpt-5/gpt-5_new_params_and_tools)
- [Inverted pyramid structure (Australian Government Style Manual)](https://www.stylemanual.gov.au/structuring-content/types-structure/inverted-pyramid-structure)
