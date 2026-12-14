---
day: 81
title: "X-Live: Concurrent Speaking and Acting in Real-Time Voice Agents"
short_title: "X-Live (a voice AI with two mouths: one talks to you, one quietly runs your errands)"
authors: "Hengtao Wu, Zhanxun Liu, Ningkai Wu, Yifan Duan, Xie Chen"
year: 2026
link: "https://arxiv.org/abs/2612.14829"
track: "Frontier"
section: "Frontier"
tldr: "A voice assistant that runs long errands in the background works better if its brain splits at the very end into two small parallel outputs, one that only talks and one that only writes task commands, both told the same one-word decision first, and on a new benchmark of messy multi-task voice conversations this more than doubles the task success of the best open rivals."
---

# Day 81: X-Live: Concurrent Speaking and Acting in Real-Time Voice Agents

Hengtao Wu, Zhanxun Liu, Ningkai Wu, Yifan Duan and Xie Chen, X-LANCE Lab at Shanghai Jiao Tong University and the Shanghai Innovation Institute. Xie Chen's lab is one of the strongest academic speech groups in China. Submitted to arXiv on December 9, 2026, and featured on Hugging Face Daily Papers the same week. The authors say code, models, training data and the benchmark are released. [Read the paper](https://arxiv.org/abs/2612.14829). Track: Frontier.

A note on this brief: I read the full paper text, including the appendices on training, the inference engine and the benchmark. The analogies and the walkthrough framing are mine; the numbers are the paper's.

## TL;DR

When a voice assistant has to keep chatting with you while errands run in the background, it does better if the last few layers of its brain fork into two parallel outputs, a "mouth" that only talks and a "hand" that only writes task commands, with a tiny classifier deciding first which kind of action this moment calls for and telling both sides.

## What it builds on

- **Attention Is All You Need (Day 9)**: the model is a Transformer, and the trick works by splitting a Transformer's top layers into two copies.
- **Whisper (Day 19)**: the system is a "cascade" that turns your speech into text first, then text back into speech. Whisper-style recognition is the first link.
- **InstructGPT/RLHF (Day 16)**: the base model is trained with supervised examples and then reinforcement learning against a scored reward, the same two-step recipe.
- **ReAct (Day 18)**: the agent interleaves talking and acting with tools; X-Live does both literally at the same time.
- Recent frontier days: **Full-duplex on a budget (Day 50)** taught a frozen model when to talk while listening. **Duopra (Day 68)** argued that voice AIs that hand tasks to a separate "backend brain" rarely actually start the task, and trained one model to do both. **Speak Early, Commit Late (Day 77)** let a voice model start speaking while a hidden copy kept thinking. X-Live takes a middle path between those: keep a backend that runs long jobs, but split the frontend's *output* in two.

## The world before this paper

Voice assistants have moved from walkie-talkie style (you talk, it waits, it talks) to **full-duplex** (it listens while it talks, so you can interrupt). The next expectation is that they *do things*: book a flight, fix a spreadsheet, search for apartments, jobs that take seconds or minutes. The popular design for that is **frontend-backend**: a fast voice model chats with you (the frontend) and hands long jobs to a slower, smarter agent (the backend) that runs them in the background. But inside the frontend, one model still writes a single stream of output that mixes "what I say to you" with "the command I send to the backend." That causes trouble. While it's writing a precise command, it isn't talking. If you say "actually, make it evening" while a search is running, the model must both answer you naturally and issue an exact "update task 1" command in one breath, and the two jobs interfere: the speech gets stiff, or the command gets sloppy, or the speech talks about an old request while the command handles the new one. And no benchmark tested the full life of a background task: starting it, changing it mid-flight, checking on it, canceling it, and delivering results that arrive late or out of order.

## Core ideas

### 1. A voice assistant with a task manager: four verbs for background jobs

**What it is.** X-Live is a whole system, not just a model. It has four parts: a speech pipeline (speech recognition, a detector that decides when you've finished a thought, and text-to-speech), a **frontend model** that talks and controls tasks, an **asynchronous runtime** that tracks every running job, and a **backend agent** that actually does the jobs. In their experiments the backend was OpenAI's Codex coding agent.

**How it works.** The frontend controls background jobs with exactly four operations:

1. **Delegate**: start a new job ("search flights to Paris today").
2. **Update**: change a running job ("make it an evening flight").
3. **Inspect**: check status ("how's the search going?").
4. **Cancel**: stop a job ("cancel the hotel, I'll stay with a friend").

Plus a fifth choice, **No_Tool**, meaning "just talk, no task action this turn." The runtime gives every job an ID, tracks whether it's running, done, failed or waiting for clarification, and feeds those events back into the conversation as they happen. Crucially, **asynchronous** means the conversation never waits: a command can be sent off while the assistant is still speaking its acknowledgment.

**Analogy.** A good executive assistant on the phone with you, with a team of interns in the next room. The assistant never puts you on hold. They say "on it," slip a note under the door, keep chatting, and pass along results when the interns shout them out.

### 2. Two mouths, one brain: the dual-branch frontend

**What it is.** This is the paper's main invention, called **X-Live Dual**. Instead of one stream of output that mixes speech and commands, the model's top layers fork into two parallel **branches**: a **Dialogue Branch** that only writes what to say, and a **Tool Branch** that only writes the structured command.

**How it works, step by step.**

1. The frontend is a 48-layer Transformer (built from Alibaba's open Qwen3-30B-A3B model, fine-tuned for this job). A **layer** is one stage of processing; information flows up through all 48.
2. **Layers 1 to 44 are shared and frozen.** They read the whole conversation once and build an understanding of it. Frozen means their weights are not changed in this final training stage.
3. **Layers 45 to 48 are duplicated** into two lightweight versions. Each copy gets its own small add-on called a **LoRA adapter** (a cheap way to customize a big model by training a few million extra numbers instead of billions). One copy is tuned to talk, the other to write commands.
4. Both branches start from the same layer-44 understanding, then generate their outputs **in parallel**, each with its own short-term working memory (its **KV cache**, the stored notes a Transformer keeps about text it has already processed). Neither branch can see what the other is writing.
5. The spoken words stream straight to text-to-speech. The command goes through a hidden side channel to the runtime, which checks it's valid and dispatches it, often before the assistant has finished its sentence.

**Why share the bottom and split the top?** Understanding what you said is the same job for both outputs, so doing it once saves compute: the authors count 52 layer passes instead of 96 for two separate full models, about 46% less prompt processing. The extra parameters are tiny: about 4.5 million, under 0.02% of the 30-billion-parameter base. But *expressing* a chatty sentence and *expressing* an exact JSON command are different skills, so each gets its own specialized top.

**Analogy.** A simultaneous interpreter who is also taking minutes. Same ears, same understanding of the meeting, but one hand writes notes while the mouth keeps talking. Forcing both through one mouth ("Sure, I'll look, open-bracket task equals search flights, close bracket, for options") is what the old design did.

### 3. The Action Gate: decide first, then tell both branches the same thing

**What it is.** Two independent branches have a problem: they can drift out of sync. The Tool Branch might issue "update the flight search" while the Dialogue Branch is still chatting about the hotel. The fix is a tiny classifier, the **Action Gate**, that makes one decision before either branch writes a word.

**How it works.**

1. After layer 44, the gate looks at the model's internal summary of the latest moment (the representation of the last token) and picks one of five labels: No_Tool, Delegate, Update, Inspect or Cancel. It's a **linear classifier**, the simplest possible kind: essentially a weighted vote over the numbers in that summary.
2. That label is turned into an **action embedding**, a learned list of 2,048 numbers that means "this turn is a Cancel," and it's added to the shared representation that both branches start from. So both branches receive the same instruction, without seeing each other's text.
3. If the label is No_Tool, the Tool Branch is skipped entirely, saving compute on ordinary chit-chat turns.

A striking side finding: the gate is right over 96% of the time even though it's just a linear classifier. That means the model "already knows" which task action is needed before it generates anything; the decision is sitting there, readable, in its internal state. An earlier 2026 paper found the same about whether a tool is needed at all.

**Analogy.** A film director yelling "Cut!" before the actor and the sound engineer act. The actor ("I've stopped that for you") and the engineer (cancel task 1) don't need to watch each other; they both heard the same word.

**Training, briefly.** First they trained the single-stream model (X-Live Base) on about 97,000 synthetic conversations, mostly Chinese, generated from scripted scenarios, then ran one round of reinforcement learning with a reward that checked the right operation, the right task ID, the right arguments and a grounded spoken reply. Then they froze it, trained the gate, and trained only the two branch adapters plus the action embeddings. During that last step the branches were always given the *correct* action, so a gate mistake can't teach the branches bad habits.

### 4. AsyncVoiceBench: testing the messy middle of a conversation

**What it is.** A new benchmark of 100 English voice conversations, with 456 real recorded user utterances (about 26 minutes of audio), built to test what happens *after* a task starts.

**How it works.** Each episode has 4 to 6 user turns and up to 3 separate goals, drawn from 29 templates covering awkward timing: results arriving out of order, results arriving while you're mid-sentence, partial results, a task that needs clarification or fails permanently, you changing your mind, two tasks of the same kind that you must tell apart, and changing two tasks in one sentence. Search results come from a frozen fake inventory so every system faces the same world. It scores task correctness (right operation, right arguments, whole episode correct on the first try, called **Pass@1**) and conversation quality (relevant answers, naturalness, and how often follow-up questions you ask while waiting actually get answered). The authors built it only after their models were frozen and checked that its sentences don't overlap with the training data.

### Walkthrough: the Paris trip from the paper's own figure

1. **You:** "Book me a flight to Paris today." Gate says Delegate. Dialogue Branch: "Sure, I'll look for options." Tool Branch, simultaneously: delegate(search flights to Paris today). Job A starts.
2. **You:** "Also check hotels near the Louvre." Gate: Delegate. "OK, I'm checking hotels for you too." Job B starts. Both jobs now run.
3. **You interrupt while it's talking:** "Actually, make it an evening flight." The turn detector notices you mean it and stops the speech. Gate: Update. "Got it, updating the request." Tool: update(job A, evening only).
4. **You:** "How's the search going?" Gate: Inspect. "Flights are almost ready; still checking hotels."
5. **You:** "Cancel the hotel, I'll stay with a friend." Gate: Cancel. Tool: cancel(job B). Then job A finishes and the assistant delivers: "Here are the evening flights..."

At no point did you hear silence while a command was being written, and at no point did the spoken reply talk about the hotel while the command touched the flight. That second failure is the one the Action Gate exists to prevent.

## What they showed

**On an existing benchmark (Full-Duplex-Bench v3, 100 spoken tool-use scenarios with realistic stumbles and self-corrections):**

- X-Live Dual picked the right tool 88.7% of the time, got the arguments right 68.0% and solved whole scenarios on the first try 60.0%. That ties or slightly beats OpenAI's GPT-Realtime (87.6%, 68.0%, 60.0%) and beats Gemini Live 3.1 (81.7%, 58.8%, 54.0%) and Grok's voice model (43.0% Pass@1). It's the best open-source result listed.
- Its spoken answers were rated lower than GPT-Realtime's (0.68 vs 0.79 on response quality), so it isn't better across the board.
- It took its turn 100% of the time and wrongly interrupted the user only 7% of the time, the lowest of any system.

**On their new AsyncVoiceBench:**

| System | Right tool | Whole episode right (Pass@1) | Natural (0 to 1) | Follow-ups answered |
| --- | --- | --- | --- | --- |
| Gander (open rival) | 36% | 18% | 0.27 | 35% |
| Realtime-Venus Audio (Ant Group) | 65% | 23% | 0.07 | 5% |
| X-Live Base (one stream) | 75% | 37% | 0.58 | 78% |
| **X-Live Dual** | **81%** | **47%** | **0.62** | **72%** |

The cleanest comparison is Base vs. Dual: same speech parts, same runtime, same backend, only the split differs. Dual wins on task success (37% to 47%) and response quality. The rivals often got the tool call right but fell apart in conversation: the Venus systems answered only 3 to 5% of follow-up questions asked while a job ran.

**The ablation that explains the design.** Remove the action embedding and task success barely changes (47% to 48%), but conversation quality collapses: follow-ups answered drop from 72% to 52%, and naturalness from 0.62 to 0.48. On special diagnostic conversations, about 45% of turns showed the "two branches out of sync" failure, the tool doing the current thing while the voice answered an older request. So the shared one-word decision is what keeps the mouth and the hand talking about the same thing.

**Humans agreed, partly.** Six listeners rated 20 episodes blind. Dual beat Base on naturalness (3.90 vs 3.22 out of 5) with a statistically solid gap; the gaps on overall and response quality were in the same direction but not statistically certain.

## Limitations

- **It's not faster.** On a single timed request, the old single-stream Base actually started speaking slightly sooner (0.08 vs 0.10 seconds) and finished its command sooner (2.7 vs 3.3 seconds), because both branches share the same GPUs. The win is quality and coordination, not speed. Dual also costs about 7% more compute.
- **Filler talk.** 93.5% of turns start with a brief "Sure, on it" before results exist, which one benchmark counts as unnecessary filler. Whether users find that reassuring or annoying is a design choice.
- **Follow-ups got slightly worse.** Base answered more follow-up questions (78% vs 72%) and answered them faster (1.7 vs 2.2 seconds median).
- **Cascaded, not end-to-end.** It still turns speech into text and back, so it loses tone of voice and inherits each component's errors. The split hasn't been tried inside a model that hears audio directly.
- **Self-built benchmark, AI judge.** AsyncVoiceBench is new and made by the same team; conversation quality is judged by GPT-5.2 reading transcripts, which can't hear prosody. The human study is small (20 episodes).
- **Narrow testing.** One backbone model, English-only benchmark, training data mostly synthetic and mostly Chinese. And if the gate wrongly says No_Tool, that turn's command simply never happens; there's no recovery.
- **A live debate.** Duopra (Day 68) argued the opposite instinct: one model that both talks and acts directly, no separate backend. X-Live keeps the backend and splits the frontend. They test on different things, so neither settles it.

## Where this is today

### How it IS used

- **The frontend-backend pattern is now mainstream in big-lab products.** OpenAI's **GPT-Live** (announced July 8, 2026) powers ChatGPT Voice: the voice model handles the live conversation and hands web search, deeper reasoning or complex work to a frontier model, keeping the conversation going while that runs. Its developer docs say "live speech and delegated work continue independently," and tell developers to handle updates and cancellation in their own app and to "confirm it succeeded before telling the user that the work was canceled." That's the same lifecycle X-Live models, but left to the developer rather than trained into the model.
- **Google's Gemini Live API** offers asynchronous function calling, where functions run in parallel with the conversation and results can be delivered with policies named INTERRUPT, WHEN_IDLE or SILENT (I could only confirm the policy names from the page summary, not the full docs).
- **Open-source voice frameworks ship async tools.** LiveKit Agents added async tools in version 1.6.0 (June 2026): a tool hands back an instant "on it" message so the agent speaks immediately, posts progress updates while it runs, can play filler lines during gaps, and can be marked cancellable.
- **X-Live itself** is a research release. I found no product announced as using its dual-branch model. Its benchmark is the most likely piece to spread, since rivals like Gander and Ant Group's Realtime-Venus can be scored on it.

### How it ISN'T used

- **Blocking tool calls** (the assistant goes silent until the tool returns) are what all of the above replace. They still exist in simple bots but are clearly on the way out for anything long-running.
- **Mixing speech and commands in one stream** is still how most products work today, including the single-model designs the paper compares against. X-Live's argument is that this is the next thing to replace, but no major product has publicly adopted a split-output design yet.
- **Coordinating everything with hand-written code instead of the model** (the "external coordination" style in GPT-Live's client mode or LiveKit) remains the practical default because it's predictable. X-Live moves some of that judgment, like "is this an update or a new task?", into the model itself.

### Lineage

Speech recognition (Whisper) + chatbots -> cascaded voice bots that block on tools -> full-duplex talkers (Moshi, 2024) -> frontend-backend voice agents with async tools (GPT-Live, LiveKit async tools, Gemini Live, 2026) -> X-Live: a frontend whose output splits into a talking branch and a task branch, coordinated by one shared decision.

## Why it matters for Brendan

**Unstall.** This paper is nearly a blueprint for a voice-first chief of staff for real estate agents. An agent driving between showings will say "pull comps for 412 Elm," then "also draft the counteroffer email," then "actually use a 30-day close," then "where are we on the comps?" Those are literally Delegate, Delegate, Update, Inspect. Three concrete takeaways. First, design Unstall's task layer around those four verbs with job IDs and statuses, so "cancel the email" always knows which job. Second, test the messy cases AsyncVoiceBench lists: results arriving while the agent is mid-sentence, out-of-order results, a job that needs clarification ("which buyer?"), two similar jobs to tell apart. Third, the ablation's warning applies even if you just use GPT-Live or LiveKit: the most common failure isn't a wrong task, it's the voice talking about an old request while the system acts on a new one. Log and check for that.

**Amelia.** Less direct, but the "one shared understanding, two specialized outputs" pattern fits a live conversation tool: one branch could speak or display, while another quietly writes structured memory updates per speaker, coordinated by a single decision about what just happened.

## Key terms

- **Full-duplex**: a voice system that can listen and speak at the same time, so you can interrupt it.
- **Frontend-backend agent**: a fast conversational model (frontend) that hands long jobs to a slower worker agent (backend) running in the background.
- **Asynchronous execution**: starting a job and continuing the conversation without waiting for the job to finish.
- **Dual-branch architecture**: a model whose top layers fork into two parallel copies, one for speech and one for task commands, sharing everything below.
- **Action Gate**: a tiny classifier that picks No_Tool, Delegate, Update, Inspect or Cancel before either branch generates anything.
- **LoRA adapter**: a small set of extra trainable numbers that customizes a big frozen model cheaply.
- **Pass@1**: the share of test cases solved completely correctly on the first attempt.

## If you only have 10 more minutes

Read **Figure 3 and Section 3.1** (page 4): the timeline at the bottom of Figure 3 shows the whole idea in one picture. Then read **Section 4.6, the ablation** (page 8), which is where the paper explains *why* the shared action signal matters, with the 45% out-of-sync finding. Skip Appendix B (the vLLM engineering for sharing memory between branches) unless you plan to serve models yourself, and skip the decontamination details in Appendix C.2.

## One question to think about

X-Live's assistant says "Sure, on it" before anything has happened, 93.5% of the time. For a real estate agent mid-drive, is an instant acknowledgment that might later turn into "sorry, that failed" better or worse than a slightly slower reply that's only spoken once the job is actually underway?

## Sources

- [X-Live: Concurrent Speaking and Acting in Real-Time Voice Agents (arXiv 2612.14829)](https://arxiv.org/abs/2612.14829)
- [OpenAI: Introducing GPT-Live](https://openai.com/index/introducing-gpt-live)
- [OpenAI developer docs: Delegation and tools in GPT-Live](https://developers.openai.com/api/docs/guides/live-delegation)
- [Google Cloud: Asynchronous function calling with Gemini Live API](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/live-api/asynchronous-function-calling)
- [LiveKit blog: Async tools for voice agents](https://livekit.com/blog/async-tools-voice-agents)
- [LiveKit docs: Async tools](https://docs.livekit.io/agents/logic/tools/async/)
- [Zerohour listing of the Hugging Face Daily Papers entry](https://zerohour.day/item/43c02a9acab64a16db2d6fc886cfec849cd48e13)
