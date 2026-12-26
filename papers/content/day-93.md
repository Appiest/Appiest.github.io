---
day: 93
title: "Learning What to Remember: Dedicated Memory Writers for Long-Term AI Agents"
short_title: "MemoraX W1 (a small model trained only to decide what an AI should remember)"
authors: "Heng You, Jinyi Liu, Haoran Li, Yuanliang Zhu, Hao Wei, Xiaoyong Chen, Qiyu Wu, Dong Li, Yan Zheng, Jianye Hao (MemoraX AI Team)"
year: 2026
link: "https://arxiv.org/abs/2612.37536"
track: "Frontier"
section: "Frontier"
tldr: "Instead of asking a big general chatbot to jot down notes about you, MemoraX trains a small 9-billion-parameter model whose only job is writing structured, source-linked memories, rewards it by whether those memories later answer questions correctly and penalizes it for wordiness, and it beats Mem0, Supermemory, MemOS and others on a memory benchmark while a second version stores half as much for a 3-point drop."
---

# Day 93: Learning What to Remember: Dedicated Memory Writers for Long-Term AI Agents

Heng You, Jinyi Liu, Haoran Li, Yuanliang Zhu, Hao Wei, Xiaoyong Chen, Qiyu Wu, Dong Li, Yan Zheng and Jianye Hao, writing as the MemoraX AI Team (the paper lists no university affiliations, only memoraxai.com email addresses). Posted to arXiv on December 22, 2026, as the technical report for "MemoraX-Text-Writer-1.0," and the top-ranked paper on Hugging Face Daily Papers on December 24. It is a preprint, so it has not been peer reviewed. [Read the paper](https://arxiv.org/abs/2612.37536). Track: Frontier.

**How I read it.** I read the paper through the arXiv abstract, the PDF (including its main results table, method appendix and limitations section) and two summaries (HyperAI and ArXivSignals). The arXiv HTML version was rate-limited for my fetch tool today, so a few figure values I could only read from the text, not the charts. Analogies, the walkthrough and anything marked "my illustration" are mine.

## TL;DR

Remembering well is a skill worth training on its own: a small model trained only to write tidy, source-linked notes, and graded on whether those notes later help answer real questions, beats much bigger general models and the popular memory products at it.

## What it builds on

- **GPT-3 (Day 11)** and **InstructGPT (Day 16)**: the writer is a language model fine-tuned to follow a strict output format. InstructGPT's recipe (supervised fine-tuning, then reinforcement learning from a reward) is the same skeleton used here.
- **RAG (Day 14)**: every memory system is a cousin of retrieval-augmented generation. You store text, search it later, and paste the relevant bits into the model's prompt. This paper focuses on the step RAG mostly skipped: deciding what gets stored in the first place.
- **word2vec (Day 4)**: memories are found later by "vector search," which turns text into lists of numbers (embeddings) so similar meanings land close together.
- On this site's frontier days: **MemoryTax (Day 28)**, **The components of agent memory (Day 45)**, **Leto (Day 62)** and **pix2mem-agent (Day 78)** all wrestled with what agent memory should store. **The Memory Trap (Day 47)** showed what goes wrong when sloppy memories overgeneralize. This paper is the most direct attempt yet to *train* the writing step.

## The world before this paper

By late 2026, almost every serious AI assistant has some form of long-term memory: ChatGPT keeps "saved memories" and can reference past chats, and developers bolt on memory layers like Mem0, Supermemory or Zep. Almost all of them share one hidden design choice. After each conversation, they send the transcript to a general-purpose model like GPT or Claude with a prompt that says, roughly, "extract the important facts about the user." That works, but it is unreliable in three ways the paper names: **completeness** (it forgets the condition, like "only on weekdays," or the date), **structural consistency** (the same kind of fact gets written differently each time, which makes it hard to find or update), and **cost** (a big model writes long, chatty notes, and you pay to store, search and reread every word, forever). Nobody was training a model specifically to be good at this one job.

## Core ideas

### 1. A dedicated memory writer, separate from the chatbot

**What it is.** A memory system has roughly three jobs: **write** (decide what to save from a conversation), **retrieve** (find the right saved memories later) and **answer** (the main model uses them). The paper pulls the *write* job out and gives it to its own model, MemoraX W1, built on **Qwen3.5-9B**, an open model from Alibaba with 9 billion **parameters** (the adjustable numbers inside a neural network; more parameters usually means more capable and more expensive). The writer does nothing else. It never chats with the user.

**How it works, step by step.**

1. A new chunk of conversation arrives (the paper calls it `current_turn`), optionally with a few earlier turns for context (`history_turns`).
2. The writer reads it and outputs zero or more memory records in a fixed format (idea 2).
3. If nothing in the chunk is worth keeping, the right answer is to output nothing. The training data deliberately includes these "empty" cases, so the model learns that silence is sometimes correct.
4. Records are saved to a store. Later, a separate retriever and answer model use them.

**Analogy.** On a film set, the director doesn't also keep continuity notes. A dedicated script supervisor watches every take and writes down exactly what matters ("glass half full, left hand, take 4") in a standard format. They're not the most powerful person on set, but they are trained for that job, and the whole production depends on their notes.

**Why separate it?** A specialist can be much smaller and cheaper than the general model, and you can train it directly on the thing you care about. The paper even trains a 0.8-billion-parameter version that scores about 90% as well as the 9B one with under a tenth of the size, which is small enough to imagine running on a phone or laptop.

### 2. A five-field memory format that keeps its receipts

**What it is.** Every memory the writer produces has exactly five fields:

| Field | What it holds | Why |
| --- | --- | --- |
| `bucket_type` | the category of memory (the appendix examples include "evidence" and "timeline") | organized storage |
| `subject_key` | who or what the memory is about | stops facts about your sister being filed under you |
| `predicate_key` | the relation, like a preference, a plan, a current state | makes the same kind of fact look the same every time |
| `text` | one self-contained sentence that keeps conditions, time and state | readable on its own, months later |
| `source_ids` | pointers back to the exact messages it came from | traceability: you can always check the original |

**A real example from the paper's appendix.** Bucket "evidence," subject "task:project_timeline_reminder," predicate "task.goal," text: the user asked for a reminder to send the revised timeline to the design team at 9:30 AM on June 18, 2026, source ["m1"]. Notice the text keeps the time, the date and the recipient. A lazy summary ("user has a deadline") would be useless.

**Analogy.** A library catalog card versus a sticky note. A sticky note says "good book about birds." A catalog card says title, author, subject, shelf location and where it was acquired. Five fields seems fussy, but it's what lets you find, compare and audit things at scale.

**Add-only.** The writer only *adds* records. It never edits or deletes old ones, and it doesn't even look at what's already stored. Handling "I moved from Boston to LA" (which should retire an old fact) is left to some other component. This keeps the writer simple, but it's also the paper's biggest limitation (see below).

### 3. Grading notes by whether they work later (reward = future answers minus wordiness)

**What it is.** How do you train a model to "write good memories" when there's no single right answer? The paper's trick is to judge memories by their *usefulness downstream*.

**How it works, step by step.**

1. **Supervised fine-tuning (SFT).** First, the model is shown many example chunks paired with ideal memory records, drawn from finance, healthcare, companion chat, office tasks and fiction, and learns to imitate them. ("Fine-tuning" means further training an existing model on a narrower task.) This teaches the format.
2. **Reinforcement learning (RL).** Then the model practices. For each source chunk, the authors prepared questions that the memories *should* be able to answer ("retention" questions) and checks on things that *shouldn't* be invented ("omission" questions). The writer produces memories; a **frozen** (unchanging) answer model tries to answer the questions using only those memories; a frozen **judge** model scores the answers from 0 to 1.
3. **Length penalty.** The score is reduced if the memories are long relative to the original chunk. So the writer is pushed to be complete *and* brief.
4. **GRPO.** The specific RL method is **Group Relative Policy Optimization**: for each chunk, the model writes several different attempts, and each attempt is rewarded for being better than the group's average. It's a cheaper relative of the RLHF method from Day 16, popularized by DeepSeek. A **KL penalty** keeps the model from drifting too far from its starting behavior (so it doesn't find weird shortcuts that game the judge).

**Analogy.** Imagine training a new assistant to take meeting notes. You don't grade the notes on style. A week later you ask them, "What did the client say about the budget?" If their notes let them answer correctly, they get credit. If their notes were ten pages long, they lose some.

**A mental picture.** Chunk: "My daughter is allergic to peanuts, so for her birthday on the 14th please find a bakery that's nut-free." Test question later: "What constraint applies to the bakery order?" A note that says "user planning birthday" scores 0. A note that says "user's daughter: birthday party on the 14th; bakery must be nut-free (daughter allergic to peanuts)" scores 1. (My illustration.)

### 4. Two dials: a Quality Writer and an Efficient Writer, then one model with a switch

**What it is.** The RL runs in two phases with different strictness about length:

- **Quality Writer**: a relaxed length penalty. Writes richer memories.
- **Efficient Writer**: starts from the Quality Writer and trains again with a much stronger length penalty.

The trade-off: the Efficient Writer stores **52.1% fewer memory tokens** (tokens are word-pieces, the unit models read and bill by) for a drop of only **3.13 points** in question-answering accuracy (92.49 down to 89.36 on internal tests).

**One model, two modes.** Running two separate models is annoying in production. So in an extra offline experiment, the authors merged them into one model that switches mode based on a line in its **system prompt** (the hidden instruction at the top of a conversation). They used **DPO** (Direct Preference Optimization: training on pairs of "this output is better than that one") and **distillation** (training a student model to copy teachers), with both writers as teachers. The merged model's Quality mode stayed close to the Quality teacher, its Efficient mode slightly *beat* the Efficient teacher, and in 98% of cases Efficient mode was strictly shorter.

**Analogy.** A court stenographer versus a reporter's notebook. Same person, two modes: verbatim when it matters, shorthand when space is tight.

## Walkthrough: one conversation becomes memories

My illustration, using the paper's format and pipeline.

1. **Conversation.** A real estate client says: "We're pre-approved up to 1.2 million. My wife works from home, so we need a real office, not a nook. And no HOA, we had a bad experience."
2. **Writer runs.** It outputs three records, for example:
   - subject "client:the_parks", predicate "budget.max", text "Pre-approved for up to $1.2M (as of this call).", source [m3]
   - subject "client:the_parks", predicate "preference.required_feature", text "Need a dedicated home office (spouse works from home); a nook is not acceptable.", source [m3]
   - subject "client:the_parks", predicate "preference.exclusion", text "No HOA properties, due to a past bad experience.", source [m3]
3. **Nothing else.** Small talk about the weather produces no records.
4. **Storage.** Each record is turned into an embedding and stored with its source link.
5. **Two months later.** The agent asks the assistant, "Which new listings fit the Parks?" The retriever does a **vector search** (find records whose meaning is closest to the question), removes duplicates, and returns the three records in source order. The answer model filters listings using them.
6. **Audit.** If the client says "I never said no HOA," the agent clicks the source link and sees the exact message.
7. **What's missing.** If the client later says "Actually we're fine with a small HOA," the writer just adds a new record. Nothing in this paper's writer retires the old "No HOA" one; the system above it has to handle that conflict.

## What they showed

**Training progress (internal tests, 600 questions over 298 chunks).**

| Model | QA score | Storage (relative) |
| --- | --- | --- |
| After SFT only | 76.68 | 32% of Quality |
| Quality Writer | 92.49 | 100% |
| Efficient Writer | 89.36 | 48% |

So RL added about 16 points over plain imitation. Interesting detail: the SFT model was *shorter* than either RL model. It was brief because it was missing things.

**The main benchmark: MemoraX-MemBench** (the authors' own, private, 31 sources, seven capability families, scores 0 to 100). Every system used the same answer model and judge, so only the memory system differs.

| System | Overall | Fact recall | Temporal | Personalization | Rules and examples |
| --- | --- | --- | --- | --- | --- |
| W1 Quality | **75.54** | **82.81** | **85.38** | 57.57 | **36.84** |
| W1 Efficient | 71.78 | 78.69 | 78.53 | **61.45** | 32.87 |
| EverMemOS | 64.99 | 73.66 | 66.58 | 55.34 | 19.13 |
| Supermemory | 58.31 | 65.79 | 50.73 | 52.74 | 24.50 |
| Mem0 | 57.60 | 64.77 | 52.73 | 57.82 | 15.82 |
| Qwen3.5-9B, untrained | 56.54 | 61.77 | 57.33 | 41.10 | 22.27 |
| Hy-Memory | 53.38 | 59.09 | 50.68 | 44.02 | 18.60 |
| MemOS | 41.39 | 46.14 | 34.12 | 39.95 | 15.32 |

(The full table also has multi-hop, "governance" and safety-and-privacy columns. The Quality Writer leads six of the seven categories. The one it loses is personalization, to its own Efficient sibling, with Mem0 close behind at 57.82.)

Two things stand out. First, the **temporal** column: 85 versus roughly 50 to 67 for the others. Keeping dates and "as of when" in the text field really pays off. Second, the untrained 9B model already roughly matches Mem0, which mostly relies on prompting much bigger models. Specialization is doing real work.

**Eight public benchmarks.** LoCoMo and a refined version (long multi-session chats, from Snap Research), PersonaMem and PersonaMem-v2 (tracking a user's evolving persona), ScriptMem, Travel, Shop and BEAM-1M (very long contexts). The Quality Writer scored highest on six; the Efficient Writer took Travel and Shop. I could only read who won, not the exact numbers, since those are in a chart.

**Small model.** The 0.8B writer improved 22.87 points over its own base and reached about 90.4% of the 9B Quality Writer's overall score.

**Why it's convincing.** The comparison holds the answer model and judge fixed, so it isolates the memory system. And the gains line up with the design: the source-linked, condition-preserving format is exactly what you'd expect to help on temporal and fact-recall questions.

## Limitations

What the authors say:

- **Add-only.** The writer never reads existing memories, so it can't merge duplicates, resolve contradictions, update stale facts or delete anything. For real people whose lives change, that's a big missing piece.
- **System-level scores.** Results measure the whole pipeline (writer plus their retriever, answer model and judge). Swap any of those and the rankings could shift.
- **Annotation errors.** The training examples themselves can drop conditions or misattribute facts, and spot checks can't rule that out. Other languages and new domains are untested.
- **Two checkpoints** are awkward to deploy; the merged one-model version is only an offline experiment so far.

What summaries and I would add:

- **The home-team benchmark.** MemoraX-MemBench is private and was also used to pick which checkpoint to keep, so its scores aren't truly "held-out" (data the model was never tuned against). The public benchmarks matter more, and I couldn't verify their exact margins.
- **Token savings aren't cost savings.** They don't report training cost, latency or serving cost.
- **No ablations of the format.** They never test, say, four fields versus five, so we don't know which parts of the schema matter most.
- **Not released.** Weights and the evaluation harness aren't public; access is by request. This is also a company's technical report comparing itself to competitors, which deserves extra skepticism until others reproduce it.
- **Judge-graded.** Both training and scoring rely on AI judges, which can have blind spots.

## Where this is today

### How it IS used

- **The "extract facts with a model" pattern is everywhere.** **Mem0**, the most widely used open-source memory layer, raised $24M in October 2025, reported 41,000+ GitHub stars, 186 million API calls a quarter, and was named the exclusive memory provider for AWS's Agent SDK. Its own 2025 paper describes the approach MemoraX is trying to improve on: a general model extracts salient facts from each conversation, and a second step decides whether to add, update or delete stored ones. Mem0 claimed over 90% token savings versus stuffing the whole history into the prompt. Mem0 is one of the baselines MemoraX beats here.
- **Consumer assistants ship memory.** ChatGPT has had saved memories since 2024 and, since April 2025, can reference past chats, with user controls to view, delete or turn memory off. Claude, Gemini and others have similar features. These products don't publish exactly how they write memories.
- **Research memory "operating systems."** EverMemOS (which turns dialogue into "MemCells" and groups them into themed "MemScenes") and MemOS are active open research systems, both compared in this paper.
- **MemoraX itself** is brand new. It offers API access on request through memoraxai.com; I found no public adoption numbers.

### How it ISN'T used

- **Trained, dedicated writers are not the norm yet.** As far as I could find, the mainstream products still use prompted general models for extraction. That's the gap this paper targets, so if it holds up, expect copycats.
- **Write-only is not enough in practice.** Production systems like Mem0 already treat *updating and deleting* as essential. MemoraX W1 deliberately leaves that out, so it would have to slot inside a bigger system, not replace one.
- **"Just use a giant context window" didn't win either.** Models can now read very long inputs, but rereading everything every time is slow and expensive, which is why memory layers exist at all. Benchmarks like BEAM-1M exist precisely to test this.

### Lineage

RAG (2020, retrieve documents into the prompt) -> prompted memory extraction (MemGPT and Mem0, 2023 to 2025; ChatGPT memory, 2024) -> memory "operating systems" (MemOS, EverMemOS) -> MemoraX W1: a small model trained with reinforcement learning purely to write structured, source-linked memories.

## Why it matters for Brendan

- **Your relationship-continuity and memory startups.** This is close to a blueprint for the core of a permissioned memory product. The five-field record with `source_ids` is exactly what "permissioned" needs: if every memory points back to the message it came from, you can show a user *why* the AI believes something, let them revoke the source, and delete everything derived from it. And `subject_key` is how you keep facts about one person from bleeding into another's profile. The add-only gap is your opportunity: an "editor" layer that reconciles, expires and forgets is unsolved here.
- **Amelia.** Per-person conversation memory is literally subject-keyed memory. Pair Amelia's speaker identification (who said it) with a dedicated writer (what's worth keeping about them), and the 0.8B result suggests the writer could be small enough to run close to the device.
- **Unstall.** A real estate chief of staff lives on details with conditions and dates ("pre-approved up to X as of March," "no showings before 10 on weekdays"). The paper's biggest win was on temporal questions, exactly the kind of memory a sloppy summary drops.

## Key terms

- **Memory writer**: the component that decides what from a conversation gets saved, and in what form.
- **Structured memory schema**: a fixed set of fields every memory must fill in, here five, so memories are consistent and searchable.
- **Provenance (source_ids)**: a link from each memory back to the original message, so it can be checked or deleted.
- **GRPO**: a reinforcement learning method where the model tries several answers and each is rewarded for beating the group average.
- **Length penalty**: a deduction in the reward for longer outputs, used here to keep memories brief.
- **Distillation**: training one model to copy the behavior of one or more "teacher" models.

## If you only have 10 more minutes

Read **the section introducing the five-field protocol and the appendix example records** (the most reusable idea for your own products), then look at **Table 3, the MemoraX-MemBench results**, to see where structured memory wins and where it doesn't. Read **Section 8, Limitations**, which is unusually candid. Skip the RL training details and the DPO-plus-distillation section unless you plan to train a model yourself.

## One question to think about

This writer is trained to save what will help answer *future questions*. But in a relationship-memory product, some of the most important decisions are about what *not* to save, or what to forget when asked. How would you design a reward that teaches a model good discretion, not just good recall?

## Sources

- [Learning What to Remember (arXiv abstract)](https://arxiv.org/abs/2612.37536)
- [Learning What to Remember (arXiv PDF)](https://arxiv.org/pdf/2612.37536)
- [HyperAI summary of the paper](https://hyper.ai/en/papers/2612.37536)
- [ArXivSignals summary of the paper](https://arxivsignals.io/papers/2612.37536)
- [Blockchain.News: MemoraX W1 memory writers](https://blockchain.news/news/memorax-w1-memory-writers-ai)
- [Hugging Face daily papers ranking, December 24, 2026 (Trendoday)](https://trendoday.com/hugging-face/papers/2026/12/24)
- [TechCrunch: Mem0 raises $24M to build the memory layer for AI apps](https://techcrunch.com/2025/10/28/mem0-raises-24m-from-yc-peak-xv-and-basis-set-to-build-the-memory-layer-for-ai-apps)
- [Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory](https://huggingface.co/papers/2504.19413)
- [TechCrunch: ChatGPT can now reference your other chats](https://techcrunch.com/2025/04/10/openai-updates-chatgpt-to-reference-your-other-chats/)
- [EverMemOS: A Self-Organizing Memory Operating System](https://arxiv.org/abs/2601.02163v1)
