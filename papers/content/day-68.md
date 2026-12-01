---
day: 68
title: "Duopra: From Full-Duplex Conversation to Full-Duplex Agency"
short_title: "Duopra (a voice AI that can talk, listen and get things done at the same time)"
authors: "Chiyu Chen, Pengzhou Cheng, Chenglu Sun, Gongshen Liu, Zhuosheng Zhang and others (Shanghai Jiao Tong University, Tencent, Shanghai University, University of Bristol)"
year: 2026
link: "https://arxiv.org/abs/2611.25773"
track: "Frontier"
section: "Frontier"
tldr: "Voice AIs that can listen and talk at the same time were good conversationalists but almost never actually did anything, and this paper shows that if you teach one model to make its own silent tool calls mid-conversation (instead of handing requests to a separate 'brain' model), the share of tasks it completes jumps from about 5% to about 45 to 49%."
---

# Day 68: Duopra: From Full-Duplex Conversation to Full-Duplex Agency

Chiyu Chen, Pengzhou Cheng, Yuezhao Ma, Xiaocheng Li, Can Liu, Haonan Hu, Yao Yao, Yifei Yang, Yijie Lu, Taolei Wang, Yansi Li, Muhuan Wu, Chenglu Sun (project lead), Gongshen Liu and Zhuosheng Zhang. Shanghai Jiao Tong University, Tencent, Shanghai University and University of Bristol. Posted to arXiv in late November 2026 and among the most upvoted voice papers on Hugging Face Daily Papers that week. [Read the paper](https://arxiv.org/abs/2611.25773). Track: Frontier.

A note on how this brief was made: I read the paper's main text (Sections 1 to 6 and the limitations) directly. Details from the appendices (exact dataset sizes, training settings) came to me secondhand, so I mostly leave them out and flag the one or two I use.

## TL;DR

A "full-duplex" voice AI listens and talks at the same time like a person on the phone, but until now these models were great at the rhythm of conversation and bad at actually doing the thing you asked (booking, looking up, changing); Duopra trains a single voice model to fire off silent, private tool calls while it keeps the conversation going, and that lifts its task success on a standard benchmark from 4.7% to between 44.7% and 49.3%.

## What it builds on

From the foundations track: **Transformers (Day 9)** are the engine inside every model here. **InstructGPT and RLHF (Day 16)** introduced training a model with rewards for good behavior, which is Duopra's second training stage. **ReAct (Day 18)** gave us the idea of a model that interleaves thinking with tool use; Duopra does that, but in real time while speaking. **Whisper (Day 19)** made machines good at turning speech into text, the first piece of any voice system.

From the frontier track: **Full-duplex on a budget (Day 50)** taught a frozen model to listen while it talks. **Apriel Voice (Day 40)** put hearing, reasoning and tool calls in one open model, but in turn-by-turn style. **VISAGENT (Day 30)** routed phone calls through a marketplace of voice agents. Duopra combines these threads: full-duplex timing plus real tool use inside one model.

## The world before this paper

Most voice assistants are **half-duplex**: you talk, they wait for you to stop, then they talk. That feels robotic. **Full-duplex** models (Kyutai's Moshi was the famous open example in 2024) listen and speak simultaneously, so they can say "mm-hm," let you interrupt, and stop mid-sentence. But they were mostly chatterboxes: good at the dance of talking, not at doing tasks. The common fix was a **frontend-backend** design: the fast voice model (frontend) chats with you, and when a task comes up it writes a request in plain English to a separate, smarter text model (backend) that calls the actual tools. The authors measured this and found the weak link is not the backend; it's the handoff. In their test, the frontend passed a task to the backend in only about 11% of conversations, so the whole system succeeded only 4.7% of the time, no matter how good the backend was. A receptionist who never forwards your call to the expert makes the expert useless.

## Core ideas

**Some terms first.**

- **Full-duplex**: both sides can talk at once, like a phone call. Half-duplex is like a walkie-talkie.
- **Tool call**: the AI asking a piece of software to do something (search flights, check a calendar) and getting a result back.
- **Thinker and talker**: many voice models have two parts. The **thinker** is a language model that decides what to say and do, writing text. The **talker** turns that into speech, guided by the thinker's internal signals.
- **Hidden state**: the thinker's internal numeric "mood" at a given moment, a long list of numbers summarizing what it has understood. The talker reads these to decide how to sound.
- **Token**: a small chunk of text the model writes, roughly part of a word. Special **control tokens** are made-up words that act as switches.

### 1. One brain that hears, speaks and acts, in one-second beats

**What it is.** Instead of two separate models passing notes, Duopra is a single model that, every second, decides three things at once: am I listening or speaking, what words (if any) do I say out loud, and is there a private action I want to take that the user never hears.

**How it works, step by step.**

1. Your voice arrives in one-second slices.
2. For each slice, the thinker writes a control token, either `<|listen|>` or `<|speak|>`. That's its decision about whose turn it is.
3. If speaking, it writes the words to say, which the talker voices.
4. Separately, it can write a hidden action inside a private `<delegate>` tag. The talker never says this out loud. Actions come in two kinds: **select** (look up which tools exist for this domain) and **call** (actually run a tool, such as "find flights from LAX to JFK on Friday").
5. When a tool's result comes back, the system slips it into the model's input at the next one-second boundary, labeled as an observation. The model can then mention it naturally: "Okay, I found a 9 a.m. flight."

**The clever twist.** The old "backend" brain is still allowed, but now it's just one more tool, called `query`, that takes a self-contained task in plain English. The paper tests three setups: the model sees only `query` (Backend), only the real domain tools (Direct), or both (Both). In the Both setting, the model itself picks the route. No separate traffic controller.

**Analogy.** Picture a skilled restaurant host on the phone taking a reservation. While still chatting with you ("Sure, and is that for a birthday?"), they're typing into the booking system with their other hand. The old design was a host who had to put you on hold and shout to a manager in the back, and who mostly forgot to.

**Mental picture.** You say: "Find me a table for four tonight, oh wait, make it five." Second 1 to 3: model listens. Second 4: it says "Sure, let me check," and privately fires `call: search_restaurants(party=4)`. Second 5: you correct to five. Second 6: it privately fires a new call with party=5, and it should not use the old "4" anywhere. Getting that correction right is exactly the kind of thing the training rewards.

### 2. Three training stages: learn the format, practice for rewards, then repair the voice

**Stage 1: protocol training (supervised fine-tuning).** **Supervised fine-tuning** means showing the model many example conversations and training it to copy the right outputs. Here the examples are synthetic phone-style sessions (generated speech, mostly Chinese with some English) where the "right" output includes the listen/speak tokens, the spoken words and the hidden tool calls. Only the thinker's core layers are trained; the ears (audio encoder) and the voice parts are frozen so they don't get damaged. Result: Duopra-SFT, which knows the format.

**Stage 2: practice with rewards (reinforcement learning).** **Reinforcement learning (RL)** means letting the model try, scoring the attempt, and nudging it toward higher-scoring behavior. For each practice task, the model plays the conversation 8 times against the same scripted user audio and simulated tools. A separate AI judge checks whether what the model said out loud matches what the tools actually returned. The scoring is the interesting part, because it encodes what "good" means for a voice agent:

- Act fast: acting within about 3 seconds of the request ending scores higher than acting within 8, which scores higher than acting later.
- Stop when interrupted: you get about 2 seconds to stop talking.
- Respect corrections: using a value the user already corrected is penalized.
- Never fake it: a complete, grounded result scores highest; an honest "I got part of it" earns partial credit; making up a result the tools never returned is heavily penalized (a strongly negative score).

This happens in two rounds: first easier skills (direct calls, corrections, asking clarifying questions, interruptions, backchannels), then harder multi-step tasks such as calls that depend on earlier calls, deciding when to delegate, and recovering from tool failures.

The method behind this, **Dr. GRPO**, is a variant of a popular RL recipe that compares the 8 attempts against each other and pushes toward the better ones, instead of needing a separate model to estimate scores. Training only touches small add-on weights (**LoRA adapters**, a cheap way to fine-tune by learning small adjustments instead of rewriting the whole model), and a leash (**KL penalty**) keeps it from drifting too far from Stage 1.

**Stage 3: repair the voice.** Here is a subtle problem the paper names clearly. The talker sounds right only if the thinker's hidden states look the way the talker expects. Training the thinker to act changes those hidden states, and the speech can get mumbly. So the authors freeze everything and retrain only the small **projector**, the adapter that translates thinker states into talker input, so its output lines up with what the original model produced. On their test set, this more than halves the Chinese character error rate and lowers the English word error rate.

**Analogy.** Stage 1 is learning the rules of the job from a manual. Stage 2 is practice shifts with a supervisor scoring you. Stage 3 is a voice coach fixing the fact that all that practice made you speak too fast.

### 3. The real bottleneck was starting, not finishing

**What it is.** The paper's most useful insight is diagnostic. It separates "did the model ever start doing the task?" (call rate) from "when it started, did it succeed?" (pass given a call).

**What they found.** The old frontend-backend system called a tool in only about 10% of sessions. When it did call, it succeeded about 45% of the time. Duopra calls in 77% to 87% of sessions and succeeds 51% to 64% of the time when it does. So almost all of the improvement comes from the model actually getting started. The authors say this plainly: on the few sessions where the old system did execute a call, Duopra was not more successful.

**Analogy.** The old system was a great chef who almost never got handed an order ticket. Duopra mostly fixes the ticket handoff, not the cooking.

## What they showed

**The test.** Full-Duplex-Bench v3, a benchmark from earlier in 2026 that plays real, messy human speech (with "um," restarts and self-corrections) to voice agents and checks whether they complete chained tool tasks across four domains. 300 sessions per setup, averaged over 3 runs.

**Main numbers (Pass@1, meaning the share of tasks completed correctly on the first try):**

| System | Pass@1 |
| --- | --- |
| Base model with frontend-backend harness | 4.7% |
| DuplexOmni (another tool-using duplex model) | 17.0% |
| Duopra after Stage 1 only | 26.0% |
| Duopra, direct tools | 47.7% |
| Duopra, backend tool (Qwen3-8B) | 44.7% |
| Duopra, backend tool (DeepSeek) | 49.3% |

With the same small backend (Qwen3-8B) held fixed, success went from 4.7% to 44.7%, and the authors report this gap is statistically solid.

**Surprises.**

- Duopra working directly with tools, no backend brain at all, does about as well as Duopra with a backend. And when allowed both, it almost never delegates. A mid-sized open voice model, trained well, didn't need a bigger helper for these tasks.
- For context, the authors list published scores from commercial systems on the same benchmark: GPT-Realtime around 60%, Gemini Live 3.1 around 54%. They warn these were measured with different setups and judges, so it isn't a fair ranking. Still, an open-research model landing in the same neighborhood as commercial systems is notable.
- Conversation skills mostly held up: Duopra still takes its turn and handles interruptions at high rates.

## Limitations

- **Synthetic voices.** Training used generated speech from a limited set of voices, on one base model (a model called RV-Audio). Real callers with accents, background noise and crosstalk may break it.
- **Simulated world.** The benchmark uses prerecorded requests and fake APIs, and doesn't test the user reacting to what the agent says, which is how real calls go.
- **Lost its "mm-hm."** After training, the model stopped producing spontaneous backchannels entirely (0% on the tested items). It became more task-focused and less naturally conversational.
- **Wrong arguments.** The biggest remaining error type, per the appendix, is calling the right tool with wrong details (wrong date, wrong name).
- **Apples to oranges.** As the authors note, comparisons to GPT-Realtime and Gemini Live aren't controlled.

## Where this is today

### How it IS used

- **Full-duplex voice is in real products.** OpenAI's gpt-realtime (released August 28, 2025, with newer versions since) is a speech-to-speech model you can call over the API or even a phone line through SIP. It supports **asynchronous function calling**: in OpenAI's words, "the model can continue a fluid conversation while waiting on results." That's the same "keep talking while the tool runs" behavior Duopra trains for, inside a closed commercial product.
- **Google's Gemini Live API** supports function calling, code execution and Google Search grounding during live audio sessions. Its documentation says all functions must be declared at the start of the session.
- **Kyutai's Moshi** (2024) is the open-source full-duplex model that made "always listening, always generating sound" concrete, at about 200 milliseconds of latency in practice. Duopra cites it as a direct ancestor.
- **The frontend-backend design is still active.** NVIDIA published a frontend-backend architecture for tool calls in full-duplex speech models in fall 2026, where the voice model emits a delegation token and forwards transcripts to a text model. Duopra treats this as the baseline to beat, and argues the handoff itself is where things break.

How directly Duopra itself is used: it's a fresh research paper, so not yet in products. Its main idea (one model makes private tool calls inside the conversation stream) is close to what commercial systems already ship, and its contribution is showing how an open model can be trained to do it, and why the two-model design underperforms.

### How it ISN'T used

- **Classic cascaded pipelines** (speech-to-text, then a text model, then text-to-speech) still power many phone bots because they're easy to build and debug. The Full-Duplex-Bench v3 authors found such a pipeline had perfect turn-taking but was the slowest by far (about 10 seconds to respond). Full-duplex models are replacing them where latency matters.
- **Delegating everything to a big backend** looks less necessary than assumed, at least for tasks of this size, per this paper. That's one result on one benchmark, so treat it as a strong hint, not a settled fact.

### Lineage

Speech recognition (Whisper) + chatbots -> cascaded voice bots -> full-duplex talkers (Moshi) -> frontend-backend voice agents -> one model that talks and acts at once (Duopra, gpt-realtime with async calls).

## Why it matters for Brendan

**Unstall.** A voice-first chief of staff for real estate agents lives or dies on exactly this: an agent driving between showings says "Move my 3 o'clock to 4, no wait, 4:30, and text the Hendersons," and the system has to update the calendar and send the text while still talking, using 4:30 and not 4. Duopra's reward design is a ready-made checklist for Unstall: act within a few seconds, honor corrections, stop when interrupted, and never claim something happened that the tools didn't confirm. The "never fake it" rule matters a lot when the action is texting a client. The diagnostic in Idea 3 is also directly useful: if Unstall underperforms, first measure how often the voice layer even starts a task before blaming the planning model.

**Amelia.** Duopra's private-action channel (actions the user never hears) is a natural fit for live speaker memory: while a conversation flows, the model could silently write "Speaker B mentioned her daughter starts at USC" to a per-person memory store without interrupting anyone. The paper doesn't do multi-speaker settings, so this is an extension, not something it shows.

## Key terms

- **Full-duplex**: a voice system that can listen and speak at the same time, so it can be interrupted and can say "mm-hm."
- **Frontend-backend agent**: a fast voice model that chats and hands tasks in plain English to a separate model that uses tools.
- **Thinker / talker**: the part of a voice model that decides what to say and do, and the part that turns it into sound.
- **Pass@1**: the share of tasks done correctly on the first try.
- **Reinforcement learning with rewards**: letting a model try many times, scoring each try, and nudging it toward higher scores.
- **Projector**: a small adapter that translates the thinker's internal signals into input for the talker.

## If you only have 10 more minutes

Read **Section 1** (the introduction) for the 11% handoff diagnosis; it's the clearest statement of the problem. Then look at **Table 1** and the short **Section 5.3** on initiation versus execution, which is the paper's most quotable finding. Skip the formal notation in Section 3 and the appendix tables on hyperparameters unless you're building one.

## One question to think about

Duopra got much better partly by learning to act within about 3 seconds instead of asking clarifying questions. For a real estate agent's assistant, when is acting fast on a slightly wrong guess worse than pausing to ask, and how would you write that tradeoff into a reward?

## Sources

- [Duopra: From Full-Duplex Conversation to Full-Duplex Agency (arXiv 2611.25773)](https://arxiv.org/abs/2611.25773)
- [Hugging Face Daily Papers, week of November 22, 2026](https://huggingface.co/papers/week/2026-W48)
- [OpenAI: Introducing gpt-realtime](https://openai.com/blog/introducing-gpt-realtime/)
- [OpenAI Realtime API: function calling guide](https://developers.openai.com/api/docs/guides/realtime-function-calling)
- [Google Cloud: Built-in tools for the Live API](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/live-api/tools)
- [Moshi: a speech-text foundation model for real-time dialogue (Kyutai)](https://arxiv.org/html/2410.00037v1)
- [Full-Duplex-Bench-v3 (Hugging Face paper page)](https://huggingface.co/papers/2604.04847)
- [A frontend-backend architecture for tool calls in full-duplex speech models (NVIDIA)](https://arxiv.org/pdf/2609.19334)
