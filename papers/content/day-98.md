---
day: 98
title: "LLaDA3.0-Live: Listening, Speaking, and Delegating in Real-Time Full Duplex"
short_title: "LLaDA3.0-Live (an open voice AI that keeps talking with you while a helper agent does the work)"
authors: "Haoxing Chen and 37 others (Inclusion AI, AntAfu and Venus teams, Ant Group)"
year: 2026
link: "https://arxiv.org/abs/2612.44721"
track: "Frontier"
section: "Frontier"
tldr: "Ant Group released an open voice model that listens and speaks at the same time, decides every 0.4 seconds whether to talk, wait or just say \"mm-hmm\", and hands real tasks to a separate agent so the conversation never stalls, reaching within a few points of OpenAI's and Google's live voice models on conversation flow."
---

# Day 98: LLaDA3.0-Live: Listening, Speaking, and Delegating in Real-Time Full Duplex

Haoxing Chen and 37 other authors from Inclusion AI, the AntAfu and Venus teams at Ant Group. Submitted to arXiv on December 28, 2026, with code and weights released on GitHub and Hugging Face the same week. It appeared on Hugging Face Daily Papers on December 30. [Read the paper](https://arxiv.org/abs/2612.44721). Track: Frontier.

**How I read it.** I couldn't open the arXiv page itself during this run, so I worked from the paper's abstract and three detailed write-ups that reproduce its tables, the model card and the README (Neurohive, OrcaRouter and Let's Data Science), plus a German summary that lists open questions. Those sources agree on every number below. Everything here is the authors' own measurement; no outside lab has tested it yet. The walkthrough and anything marked "my illustration" are mine.

## TL;DR

A good live voice assistant needs two brains that run at different speeds, a fast one that handles the rhythm of conversation (when to talk, when to stop, when to say "mm-hmm") and a slow one that actually does the task, and this paper is the first fully open model built around that split, with a trick from diffusion models that lets the fast brain write several words per step.

## What it builds on

- **Whisper (Day 19)**: speech recognition at scale. Older voice assistants chained Whisper-style transcription, a text model and a voice synthesizer. LLaDA3.0-Live replaces that chain with one model that hears audio directly.
- **Attention Is All You Need (Day 9)** and **GPT-3 (Day 11)**: the language model at the center (the "Thinker") is a Transformer that, like GPT-3, normally writes one token at a time.
- **Denoising Diffusion (Day 12)**: the "LLaDA" in the name stands for a family of language models that write text by **diffusion**, filling in a whole block of blanked-out words over a few steps, the way image diffusion cleans up a noisy picture. This paper uses that to speed up the Thinker.
- **ReAct (Day 18)**: reasoning and acting with tools. Here the acting is handed off to a separate agent.
- On this site's frontier days: **Duopra (Day 68)**, **X-Live (Day 81)** and **MiniSkydive (Day 91)** all explored a voice AI that keeps talking while work happens in the background. **Speak Early, Commit Late (Day 77)** split "start talking fast" from "commit to the answer later." **Apriel Voice (Day 40)** was an earlier open model that hears, thinks and calls tools. This paper is the most complete open release of the pattern so far.

## The world before this paper

Most voice assistants are **half duplex**, like a walkie-talkie: you talk, it waits for silence, then it talks, and while it talks it isn't really listening. That makes conversations feel stiff. Pause to think mid-sentence and it jumps in; try to interrupt and it keeps going. In 2026 the big labs moved to **full duplex** (listening and speaking at once, like a phone call): OpenAI's GPT-Live in July, Google's Gemini Live Duplex 1 and Meta's Muse Realtime Voice in December. But those are closed. Open full-duplex models existed (Kyutai's Moshi, NVIDIA's PersonaPlex), yet they mostly chat; they don't do real tasks. And there's a basic tension: a model small enough to answer in under a second is too small to reason well or run a long task, while a big model that can do the task is too slow to keep up the conversation. The question this paper answers is how to get an open model that feels natural to talk to and can still get things done.

## Core ideas

### 1. Decide every 0.4 seconds: listen, stay quiet, respond, or "mm-hmm"

**What it is.** The model is a **streaming** system: instead of waiting for you to finish, it processes sound as it arrives, in **chunks** of 400 milliseconds. For every chunk it makes one of four decisions: keep listening, stay silent, respond, or give a short **backchannel** (a tiny acknowledgment like "mm-hmm" or "right" that signals "I'm with you" without taking the turn).

**How it works, step by step.**

1. **Ears.** A 0.6-billion-parameter audio encoder (borrowed from Alibaba's Qwen3-Omni) turns each 400 ms of sound into five vectors, which are lists of numbers that capture what was said and how.
2. **Brain.** Those vectors go to the **Thinker**, the language model. It sees both what you are saying and what it is currently saying itself, and picks one of the four actions.
3. **Mouth.** If it decides to speak, it writes text tokens that go to the **Talker**, a speech synthesizer (built on Qwen3-TTS) that streams out audio in 80 ms frames. The first sound comes out about 10 ms after synthesis begins.
4. **Interruption.** If you start talking over it, the Thinker can decide "stop." The server halts synthesis and the app throws away any audio still queued. In tests it went quiet about 0.6 seconds after you started interrupting, and replied to the interruption about 1 second after you finished.

The hard part is telling apart things that sound similar: a pause in the middle of your sentence versus the end of your turn; you saying "uh-huh" (keep going) versus "uh, wait" (stop); and you talking to the assistant versus talking to someone else in the room.

**Analogy.** A good boom operator on a film set doesn't wait for the director to say "now" for every move. They track the scene continuously, a beat at a time, and make a small decision each beat: hold, follow, pull back. LLaDA3.0-Live makes that kind of tiny decision two and a half times every second.

**Mental picture.** You say: "Can you find me a... (pause) ...a quiet café near the office." A half-duplex assistant might jump in at the pause with "Sure, what would you like me to find?" This model is trained to treat that pause as mid-sentence and wait.

### 2. Talk here, work there: delegation to a background agent

**What it is.** **Delegation** means the voice model doesn't try to do hard tasks itself. When you ask for something that needs searching, planning or using a computer, it says a short confirmation out loud, sends a structured request to a separate **agent** (a program, usually a bigger AI model, that can use tools), and keeps the conversation going while the agent works.

**How it works, step by step.**

1. You ask: "Find the cheapest flight to Austin next Friday."
2. The Thinker answers out loud ("Sure, looking now") and, at the same time, writes a task request.
3. The runtime checks that the request is valid and sends it to the external agent.
4. You keep talking. You can chat about something else, or **refine** the task ("actually, morning flights only") and the paper says the search isn't canceled; the update is passed along.
5. When the agent finishes, its result arrives as part of a later audio chunk, like a note slipped into the conversation. The Thinker decides when and how to tell you, for example waiting until you finish your sentence.

For computer use, they pair it with their own agent, Agent-Venus-35BA3B. When you start speaking, that agent freezes; when you finish, it resumes from whatever is on screen with the revised instruction.

They tested three different "back-end" brains for the agent role (Qwen3.5-9B, DeepSeek4.1-Flash and Ling3.2-Flash), which shows the voice front end isn't tied to one specific agent.

**Analogy.** A producer on set takes a call from the studio while also talking to the director. "Got it, I'll have someone check the permits." The producer hands it to a coordinator, keeps the conversation with the director going, and mentions "permits are cleared" at a natural break. The producer is the Thinker; the coordinator is the agent.

**Why it matters.** This is the same design OpenAI uses in GPT-Live, where the voice model hands hard questions to GPT-5.5 in the background. LLaDA3.0-Live makes the pattern available as open code and weights that anyone can run and modify.

### 3. Draft with diffusion, check with the normal method: self-speculative decoding

**What it is.** Normally a language model writes **autoregressively**: one token (a word or piece of a word) per step, each step a full pass through the model. For live voice, every pass is delay. **Speculative decoding** is a known speed trick: a fast "drafter" guesses several tokens ahead, and the main model checks them all at once, keeping the ones it agrees with. Usually the drafter is a second, smaller model. Here, the same model does both jobs, which is why it's called **self**-speculative.

**How it works, step by step.**

1. During training, the Thinker learns two skills with the same weights: normal one-token-at-a-time writing, and **block diffusion** (filling in a block of several blank tokens at once, starting from all blanks and refining).
2. At speaking time, it uses the diffusion skill to draft a block of, say, six tokens in one pass.
3. It then runs the normal skill over that draft to check it, and keeps the longest starting run of tokens that the normal method would also have written.
4. It throws away the rest and drafts the next block from there.

On average it keeps 2.63 tokens per pass instead of 1, which means about 62% fewer passes. The README warns that this doesn't translate directly into a 2.6x faster assistant, because the comparisons also differ in other ways.

**Analogy.** A screenwriter's assistant dashes off the next line of dialogue in one go; the screenwriter reads it and says "the first four words are right, keep those, redo the rest." That's faster than the screenwriter writing every word alone, and the final script still sounds like the screenwriter.

**Worked example (my illustration).** The model wants to say "The flight leaves at nine fifteen." Diffusion drafts "The flight leaves at ten" in one pass. The check agrees with "The flight leaves at" and disagrees at "ten." It keeps four tokens, discards "ten," and drafts again from "nine." Two passes produced five words instead of five passes.

### 4. Small brain, efficient attention

**What it is.** The Thinker is a **mixture-of-experts** (MoE) model: 7.9 billion parameters in total, split into 128 "expert" sub-networks, but only 8 of them (plus one shared expert) run for each token, so only about 1.3 billion parameters do work at any moment. That's how a fairly knowledgeable model stays fast enough for live speech.

It also uses **linear attention** in three of every four layers (a cheaper way for the model to look back over the conversation, whose cost doesn't balloon as the conversation gets longer), with standard full attention in the fourth layer to keep precision. For a call that may run 20 minutes, that matters.

**Analogy.** A big production company with 128 departments where each request only goes to the eight relevant ones, so nobody's waiting for the whole building to weigh in.

## Walkthrough: one call with an interruption and a handoff

My illustration, built from the mechanics above.

1. **0.0 s.** You: "Hey, can you check if the Elm Street open house is still on Saturday..."
2. **Chunks 1 to 7.** The Thinker chooses "listen" each time. At a half-second pause it still chooses "listen," because your sentence sounds unfinished.
3. **You finish:** "...and text the sellers if it moved."
4. **About 0.7 s later.** It says "On it, checking now" and sends a task to the agent: check calendar for Elm Street open house; if the date changed, draft a text to the sellers.
5. **While the agent works,** you add: "Oh, and it's the Hendersons." The Thinker passes the refinement along rather than restarting.
6. **The model is mid-sentence** ("I'll let you know as soon as...") when you cut in: "Wait, don't text them, just tell me." It stops within about 0.6 s and replies about 1 s after you finish: "Got it, I'll just tell you."
7. **The agent's result arrives.** The Thinker waits for a natural gap and says: "It moved to Sunday at 2. I haven't texted the Hendersons."

## What they showed

All numbers are the authors' own.

**Conversation feel (Artificial Analysis "Conversational Dynamics" score, out of 100).**

| Model | Score |
| --- | --- |
| GPT-Live (OpenAI, closed) | 97.3 |
| Gemini3.8-Live (Google, closed) | 96.1 |
| **LLaDA3.0-Live (open)** | **94.3** |
| GPT-Realtime (OpenAI, closed) | 93.9 |
| PersonaPlex (NVIDIA, open) | 91.0 |
| AmphionLive 9B (open) | 87.2 |

It ranked third of the 14 systems the authors compared and first among open models. Its sub-scores: turn-taking 97, acknowledgments 97, pauses 92, interruptions 91. One caveat from OrcaRouter: Artificial Analysis itself hasn't published a row for this model yet, and the best current models on that leaderboard (StepAudio 3 Realtime at 98.9, for example) weren't in the authors' comparison.

**Speed (seconds, average).**

| Model | Reply after you finish | Stop when interrupted | Reply after interruption |
| --- | --- | --- | --- |
| **LLaDA3.0-Live** | **0.73** | 0.60 | **0.99** |
| AmphionLive 9B (open) | 1.00 | 0.99 | 1.22 |
| Qwen-Audio-3.1-Realtime (closed) | 1.24 | **0.41** | 1.40 |
| GPT-Live (closed) | 1.20 | 2.12 | 1.53 |

For the closed models, the authors subtracted network time, so this is a best-case comparison for them.

**Getting things done (where it is weaker).**

- **Full-Duplex-Bench v3** (voice tasks that require calling tools correctly): 53.0% for LLaDA3.0-Live, versus 60.0% for GPT-Realtime and 52.0% for AmphionLive. It picks the right tool very reliably (about 93%) but fills in the details of the request correctly only about 60% of the time, versus 68% for GPT-Realtime. In plain terms, it knows to call the calendar, but often gets the date or name wrong.
- **τ-Voice** (multi-turn customer-service style tasks): 18.6%, versus 82% for Qwen-Audio-3.1-Realtime. A large gap.
- **MMLU-Pro** (general knowledge): 50, versus about 60 for another Ant voice model.

**Voice quality.** On 400 hard-to-say phrases, the Talker's character error rate (how often the spoken output doesn't match the intended text) was 1.67% versus 5.31% for GPT-Realtime-2. It follows pitch and speed instructions fully; dialect instructions only 58% of the time.

**Why it's interesting.** The conversation-feel and speed numbers put an open, roughly 8B model within a few points of the best closed voice products, and faster than them at handling interruptions. The task numbers show clearly that a small conversational brain isn't enough on its own, which is exactly the argument for delegation.

## Limitations

- **Self-reported only.** No independent lab has reproduced these results, and the leaderboard it cites doesn't list it yet.
- **Weak at the actual tasks.** 18.6% on τ-Voice and about 60% argument accuracy mean the hand-off often carries a wrong detail. A voice assistant that confidently books the wrong time is worse than one that's slow.
- **Unclear rules for changes mid-task.** Outside reviewers point out that the paper doesn't spell out how a correction during a background task is handled step by step, or what happens when a result comes back stale (the agent answers the old question after you changed it). Day 97's "versioned task manager" was built to solve exactly this.
- **Delegation isn't wired up in the demo.** The released demo shows what it would send to an agent but doesn't execute it; you have to connect your own tools.
- **Two languages.** Chinese and English only. In 10 of 15 Chinese dialects, recognition errors ran from 7% to 36% of characters. It can mishear names and numbers and sometimes interrupts at the wrong moment.
- **Heavy to run.** About 22 GB of weights and more than 24 GB of GPU memory; serving several calls at once needs two GPUs. Not a phone model.
- **Licensing gaps.** The code is Apache 2.0, but at release the weights' license wasn't stated, and the model card advises reviewing its custom loading code before running it.

## Where this is today

### How it IS used

- **The talk-here, work-there split is how the leading voice products work now.** OpenAI's GPT-Live (July 2026) is full duplex and hands search, reasoning and agent tasks to GPT-5.5 in the background while it keeps talking; it replaced Advanced Voice Mode in ChatGPT. In December 2026, OpenAI's GPT-Live-1.2 added backend delegation and telephony, Google launched Gemini Live Duplex 1 in preview, and Meta launched Muse Realtime Voice with support for custom backends. LLaDA3.0-Live is an open version of the same architecture.
- **Open full-duplex voice models exist and are used as starting points.** NVIDIA's PersonaPlex, built on Kyutai's Moshi, is open (MIT plus NVIDIA's open model license, commercial use allowed) and English-only. LLaDA3.0-Live adds the delegation layer and Chinese support. It's days old: at release it had almost no downloads, and there's no hosted API or price.
- **Diffusion language models are in production elsewhere.** Inception's Mercury 2 (February 2026) is a diffusion-based reasoning model sold through an API, reported at about 1,000 tokens per second. Ant's own LLaDA 2.0 models were released openly on Hugging Face. LLaDA3.0-Live's twist is using diffusion as a drafter for a normal model rather than as the whole generator.

### How it ISN'T used

- **No product runs on LLaDA3.0-Live yet.** It's a research release from this week.
- **The old chain (transcribe, think, speak) is being replaced** for live conversation by full-duplex models, though turn-based Gemini Live 1 is still described as the most dependable production choice, with 70+ languages and faster stopping when interrupted (0.24 s versus 1.11 s for Google's own duplex model, according to one December comparison).
- **One model that does everything** (talks and also reasons through long tasks itself) isn't how anyone ships live voice right now; the big products all split the fast talker from a slower worker, which this paper's own weak task scores support.

### Lineage

Speech recognition (Whisper, 2022) chained to a text model and a voice -> turn-based voice assistants (2023 to 2025) -> open full-duplex models like Moshi and PersonaPlex, and closed full-duplex products like GPT-Live that delegate to a reasoning model (2024 to 2026) -> this paper: an open full-duplex model with built-in delegation and a diffusion drafter for speed.

## Why it matters for Brendan

- **Unstall.** This is close to the blueprint for a voice-first chief of staff. The front end handles the rhythm of a call with a real estate agent who's driving between showings: waiting through "um, the, uh, Elm Street one," not talking over them, saying "mm-hmm" while they think. The back end does the calendar, CRM and text-message work. Two concrete lessons: first, the split itself (keep the voice layer small and fast, and put task logic in a separate agent you control, which also makes it easier to swap in better agents later); second, the weak spot (right tool, wrong details about 40% of the time) tells you where to spend effort: confirm names, times and addresses out loud before acting, and read back results. Because it's open, you could in principle run it yourself instead of paying per minute for a closed API, though the GPU cost and the English and Chinese only support matter.
- **Amelia.** One of the things the Thinker has to judge is whether it is being addressed, or whether the speaker is talking to someone else in the room. That's a piece of Amelia's problem (who is speaking, to whom). This paper doesn't identify individual speakers, so it's a partial fit: useful for deciding when to stay silent in a group, not for keeping per-person memory. EvoSpeakerMem (Day 36) is the closer match for that part.

## Key terms

- **Full duplex**: listening and speaking at the same time, like a phone call, rather than taking strict turns like a walkie-talkie.
- **Backchannel**: a short "mm-hmm" or "right" that shows you're listening without taking the turn.
- **Delegation**: the voice model hands a task to a separate agent and keeps talking while the agent works.
- **Thinker and Talker**: the language model that decides what to say and when, and the synthesizer that turns its words into audio.
- **Self-speculative decoding**: the same model drafts several tokens at once (here with diffusion) and then checks them the normal way, keeping the ones it agrees with.
- **Mixture of experts (MoE)**: a model split into many sub-networks where only a few run for each token, so it's big in knowledge but cheap per step.

## If you only have 10 more minutes

Read the **architecture overview** (the encoder, Thinker and Talker figure and the four per-chunk actions) and the **delegation section**: together they're the design you would copy. Then look at the **latency table and the Full-Duplex-Bench v3 results** side by side, since the contrast between fast conversation and shaky task details is the paper's real lesson. Skip the training recipe, the linear-attention details and the Talker's prosody and dialect controls unless you're building a voice model yourself.

## One question to think about

The voice model is fast but gets task details wrong about 40% of the time, and the agent behind it is slower but more careful. When the agent's result comes back, should the voice model just say it, or read it back and ask "should I go ahead?" Where's the line, for a real estate agent on the road, between an assistant that's pleasantly quick and one that's dangerously confident?

## Sources

- [LLaDA3.0-Live (arXiv abstract)](https://arxiv.org/abs/2612.44721)
- [Neurohive: LLaDA3.0-Live, Ant Group's open voice model listens while it speaks and delegates tasks to agents](https://neurohive.io/en/news/llada3-0-live-ant-group-open-full-duplex-voice-model/)
- [OrcaRouter: LLaDA3.0-Live, Ant's open full-duplex voice model](https://www.orcarouter.ai/blog/llada-3-0-live-release)
- [Let's Data Science: LLaDA3.0-Live introduces open-source full-duplex speech model with delegation](https://letsdatascience.com/news/llada30-live-introduces-open-source-full-duplex-speech-model-94abba77)
- [Mind-Verse: LLaDA3.0-Live summary and open questions (German)](https://www.mind-verse.de/news/llada3-live-sprachdialog-hintergrundaufgaben-38a3b7605597)
- [Hugging Face Daily Papers, December 30, 2026 (Trendoday mirror)](https://trendoday.com/hugging-face/papers/2026/12/30)
- [TechCrunch: OpenAI releases new voice models for more natural live conversations](https://techcrunch.com/2026/07/08/openai-releases-new-voice-models-for-more-natural-live-conversations/)
- [The Batch: One model talks, another one thinks (GPT-Live)](https://www.deeplearning.ai/the-batch/one-model-talks-another-one-thinks)
- [yage.ai: real-time voice and video duplex, the production gap (December 24, 2026)](https://yage.ai/share/realtime-av-duplex-production-gap-en-20261224.html)
- [The Decoder: NVIDIA open-sources PersonaPlex](https://the-decoder.com/nvidia-open-sources-personaplex-a-voice-ai-that-listens-and-talks-at-the-same-time/)
- [NYU Shanghai RITS: Inception launches Mercury 2](https://rits.shanghai.nyu.edu/ai/inception-launches-mercury-2-diffusion-powered-reasoning-at-1000-tokens-per-second/)
- [Hugging Face: inclusionAI LLaDA 2.0 collection](https://huggingface.co/collections/inclusionAI/llada20)
