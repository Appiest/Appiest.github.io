---
day: 91
title: "MiniSkydive: Exploring Open-Source Full-Duplex Agents for Real-Time Computer Use and Interaction"
short_title: "MiniSkydive (an open-source AI that uses your computer while you're still talking)"
authors: "MiG Team, Nanjing University (contributors: Chang Nie, Xiaoyu Liu, Yuhao Ji, Shaoqi Dong, Yuxuan Du, Chaoyou Fu)"
year: 2026
link: "https://arxiv.org/abs/2612.35593"
track: "Frontier"
section: "Frontier"
tldr: "MiniSkydive turns an ordinary vision-language model, with no extra training, into a voice-controlled desktop agent that listens and watches the screen continuously, acts first and checks its work afterwards, and keeps a small rolling memory, which makes it about as accurate as a slow, careful agent on standard computer tasks while acting more than twice as fast."
---

# Day 91: MiniSkydive: Exploring Open-Source Full-Duplex Agents for Real-Time Computer Use and Interaction

The MiG Team at Nanjing University. The paper lists its contributors as Chang Nie, Xiaoyu Liu, Yuhao Ji, Shaoqi Dong, Yuxuan Du and Chaoyou Fu. Posted to arXiv on December 21, 2026, and the #1 paper of the day on Hugging Face on December 23. It is a preprint, so it has not been peer reviewed. [Read the paper](https://arxiv.org/abs/2612.35593). Track: Frontier.

**How I read it.** I read the paper's full HTML version on arXiv, including the appendices on the benchmark, efficiency, failure cases and case studies, plus the GitHub page. The numbers come from the paper. The analogies, the walkthrough and anything marked "my illustration" are mine.

## TL;DR

You can get a "talk to your computer and watch it work" assistant out of a normal AI model, without retraining it, by splitting listening, watching and acting into separate always-running streams, letting the model act on a reflex and only think afterwards to check, and keeping a small rolling memory with the full history saved on disk.

## What it builds on

- **The Transformer (Day 9)** and **GPT-3 (Day 11)**: the "brain" here is a large language model, a Transformer trained to predict text.
- **CLIP (Day 15)**: the idea of one model that understands both pictures and words. MiniSkydive's brain is a **vision-language model**, a model that reads screenshots as well as text.
- **Chain-of-Thought (Day 17)**: the "think step by step before answering" trick. MiniSkydive deliberately moves most of that thinking to *after* the action.
- **ReAct (Day 18)**: the "think, act, look at the result, repeat" loop that nearly every computer-use agent still follows. This paper is an attempt to break that loop's waiting.
- **Whisper (Day 19)**: speech recognition. MiniSkydive uses a small, fast streaming recognizer so it can read your words while you're still saying them.
- On this site's frontier days: **OpenGCUA (Day 25)** was a careful, turn-based computer-use agent. **NightWatch (Day 63)** used a tiny watcher to tell a slow agent when the screen changed, which is close to MiniSkydive's visual stream. **Letting Models Manage Their Own Context (Day 67)** was about what an agent should forget. **Duopra (Day 68)** and **X-Live (Day 81)** were voice AIs that talk and act at the same time; MiniSkydive brings that to controlling a whole desktop.

## The world before this paper

On December 14, 2026, OpenAI launched **Skydive**, a ChatGPT mode for Mac where you talk to your computer and it clicks and types for you while you watch. It hears your voice directly, watches a live video feed of your screen, can start before you finish your sentence, and can change course if you change your mind. OpenAI says it reacts 17 times faster than its previous computer-use tool. But it is closed: no one outside OpenAI knows how it works. Open-source **computer-use agents** (AI programs that operate a computer through the screen, mouse and keyboard) mostly work like a stop-motion film: take a screenshot, think hard, click once, take another screenshot, think hard again. That is accurate but slow, and it cannot react to things that happen between screenshots or to you speaking up mid-task. Meanwhile, **full-duplex** voice models (models that can listen and talk at the same time, like a phone call rather than a walkie-talkie) are great at conversation but nearly useless at desktop tasks. A few open projects tried to copy Skydive, but they were still mostly turn-based and had no real memory or planning. The question: can you build a Skydive-style agent in the open, from an off-the-shelf model, without any special training?

## Core ideas

### 1. Separate ears, eyes and hands that never wait for each other (decoupled perception and execution)

**What it is.** Instead of one loop that does "look, think, act" in strict order, MiniSkydive runs separate streams that are always on: an **audio stream** (the ears), a **visual stream** (the eyes) and an **execution stream** (the hands). The paper calls this **decoupled perception and execution**. "Perception" just means taking in the world; "execution" means doing things.

**How it works, step by step.**

1. **The ears.** A **voice activity detector** (a small program that only answers "is someone talking right now?", here one called Silero-VAD) listens constantly. When you start talking, a **streaming speech recognizer** (by default a small on-device model called SenseVoice-Small) turns your speech into text *as you speak*, producing **partial transcripts**: "Open the..." then "Open the PDF..." then "Open the PDF from yesterday."
2. **The eyes.** A screen monitor checks the screen many times a second (every 85 milliseconds in one of their tests) and notices when something changes. When it does, it collects the burst of changed frames.
3. **Wake-ups.** The model is only woken up when something worth reacting to happens. There are two kinds: a **speech barge-in** (you said something new) and a **frames wake-up** (the screen changed). Otherwise it stays quiet, which saves time and money.
4. **The hands.** When the model decides what to do, it sends commands one by one as they're produced, rather than waiting to finish a whole plan. Commands include open an app, click, type and scroll. It can also draw on a transparent layer over your screen (circles, ink, labels, captions) to point at things, or reply out loud, or deliberately stay silent.
5. **Interrupting.** If you say something new while commands are still queued up, the pending commands are canceled, so "no, the other one" actually stops it.

**Analogy.** A good assistant sitting next to you at your desk. They don't wait for you to finish a full sentence and then stare silently for ten seconds before moving the mouse. They hear "open the..." and are already reaching for the trackpad, while keeping one eye on the screen in case a pop-up appears, and they stop the moment you say "wait."

**A mental picture (from the paper's case study).** A user asks it to open an academic PDF. MiniSkydive starts opening the document 0.4 seconds in, while the user is still talking. At 2.8 seconds the user interrupts to redirect it to a specific table; within 340 milliseconds it has moved its on-screen highlight to Table 3.

### 2. Act on reflex, think afterwards (System 1 and System 2 in one shared memory)

**What it is.** The names come from psychology: **System 1** is fast, automatic thinking (catching a ball), and **System 2** is slow, deliberate thinking (doing long division). MiniSkydive runs the same AI model in two modes.

- **System 1 (fast mode)**: the model's "thinking" feature is switched off. When woken up by your voice or a screen change, it immediately outputs a short burst of actions.
- **System 2 (slow mode)**: a short, low-effort round of reasoning that kicks in *after* an action burst, when the screen has stopped changing, or when a multi-step goal needs checking.

**How it works, step by step.**

1. You say "Make the title bold." System 1 fires right away: select the title, press bold.
2. Then System 2 looks at the *actual screen after the action* and asks: did that work? Its answer is a small structured note (in a format called **JSON**, which is just a tidy list of labeled fields): either "verified, next step is X" or a request to use a tool.
3. The tools System 2 can call are **run_bash** (run a command in the computer's terminal, for example to check files or run tests) and **recall_history** (look back at what was on the screen during an earlier moment).
4. Crucially, both modes share **one context**, meaning one running record of the conversation, screens and actions, so the fast reflex and the slow check always know the same things. No handing notes between two different AIs.
5. System 2's reasoning text is thrown away afterwards. Only the actions and the verified results stay in the record, so the record stays short.

The paper calls this **post-action reasoning**: most agents think *before* they act ("Chain-of-Thought, then click"). MiniSkydive acts first and thinks while checking the result, because looking at what actually happened is often easier than predicting it.

**Analogy.** A chef during dinner service. They don't deliberate before every flip of the pan. They flip by reflex, then glance at the result and adjust. The slow, careful thinking happens in short check-ins, not before every move.

**Why this matters in numbers.** On a standard benchmark, turning off System 1 made the agent slightly more accurate (+0.8 points) but more than doubled its response time, from about 1.1 seconds to 2.5 seconds, and its score on tasks that need coordinating sound and sight dropped to zero. Turning off System 2 instead crashed accuracy from about 47% to about 22%. So you need both: reflexes for speed, checks for correctness.

### 3. A short notepad plus a full archive (rolling context and on-demand recall)

**What it is.** An AI model can only "see" a limited amount of recent text and images at once, called its **context window**. A desktop agent that watches the screen nonstop would overflow it in minutes, and every extra screenshot makes each step slower and more expensive. MiniSkydive keeps a small **rolling context** (a short notepad that keeps only the most relevant recent turns) and saves everything else to disk.

**How it works, step by step.** The rolling context follows three simple rules, with no extra AI call to write summaries:

1. **Pin the essentials.** The system instructions and the current task goal always stay in.
2. **Drop the boring moments.** "Silent ticks", moments where the agent checked the screen and nothing happened, are filtered out. In one test this threw away 73.1% of these passive moments.
3. **Keep words, drop old pictures.** For older turns, the raw screenshots are removed but the text log of what happened stays ("clicked Save, file dialog closed").

Meanwhile, every raw event (your speech, the commands, outputs and timestamped screenshots) is archived on disk. When the agent needs something old, System 2 can call recall_history for a time range ("what was on screen two minutes ago?"), and recall also happens automatically when a burst of screen motion settles down. A notepad holding the last 16 turns worked best; doubling it to 32 used 43.9% more input and made it 18.4% slower without helping.

**Analogy.** A film editor's assistant. They don't hold every frame of every take in their head. They keep a short list of what's happening in the current scene and a note of the director's goal, and when someone asks "what did the actor do in take three?", they pull up the footage from the archive.

**A mental picture (from the paper's case study).** In a memory task, cards on screen show orders, then flip face-down, and the user says out loud to swap two orders. MiniSkydive ties the spoken swap to the cards it saw, keeps that in its notepad, and scores 934 out of 1,000. Agents without memory forget once the cards flip.

### 4. A new test for real-time agents (Skydive-Arena)

**What it is.** Standard computer-use benchmarks measure whether an agent finishes a task, not whether it can keep up with a moving screen, react to sound, or remember things over minutes. So the authors built **Skydive-Arena**: 13 tasks in five categories (dynamic vision, audio-visual coordination, real-time collaboration, long-horizon memory, and combined tasks), each scored automatically from 0 to 1,000 on accuracy, timing and penalties. Tasks get harder in levels as you go, like a game.

**Why it's worth knowing.** It's the paper's way of making "feels fast and responsive" measurable. But because the authors built it, treat their scores on it with a bit of caution (see Limitations).

## Walkthrough: one spoken request, second by second

My illustration, stitched together from how the paper describes the system. You say: "Open my budget spreadsheet and... actually, the Q4 one, then highlight anything over a thousand."

1. **0.0 s.** The voice detector hears you start. The speech recognizer begins producing partial text.
2. **About 0.4 s.** "Open my budget spreadsheet" is enough for a speech barge-in. System 1 wakes and fires: open the spreadsheet app, search "budget."
3. **About 1.5 s.** You say "actually, the Q4 one." New speech arrives, so pending commands are canceled. System 1 fires again: click the Q4 file instead.
4. **The screen changes** as the file opens. A frames wake-up triggers. System 1 starts selecting cells.
5. **The screen settles.** System 2 runs a short check on the real screen: "Is the Q4 file open? Yes. Next: apply a rule to highlight cells over 1,000." It writes a small JSON note with that plan.
6. **System 1 executes** the highlight steps. System 2 checks again and marks the goal verified.
7. **Throughout**, the notepad keeps your goal pinned, drops idle ticks, and swaps old screenshots for text. Every raw frame is saved to disk in case you later ask, "what was the total before I changed it?"

## What they showed

**The brain.** Everything runs on one off-the-shelf model, **DeepSeek-V4.1-Flash**, with no special training for duplex or computer use. That's the headline claim: the gains come from the design around the model, not from new training.

**Standard desktop tasks (OSWorld-Verified).** OSWorld is a widely used test where agents complete 360 real tasks in real apps (documents, spreadsheets, browsers), here with up to 30 steps each.

| Agent | Success rate | Average steps |
| --- | --- | --- |
| MiniSkydive | about 47% | 16.8 |
| Same model as a careful, turn-based agent ("Baseline CUA") | about 47% | 20.6 |
| GUI-Owl-1.5-32B (a model trained specially for computer use) | 39% | |
| OpenCUA-72B | 30% | |
| Freefall (open real-time Skydive-style project) | 19% | |
| Open-Skydive (another open copy) | 14% | |

The key comparison is the first two rows: same brain, same accuracy, but MiniSkydive needs 18% fewer steps and its time per action drops from 2.67 seconds to 1.10 seconds. On a 20-task subset, its typical step took 0.8 seconds versus 2.7 seconds, about 3.4 times faster. And over a long 30-step task, the careful agent got slower and slower (from 2.3 to 5.2 seconds per step, as its record filled up), while MiniSkydive stayed under 1 second.

**Real-time tasks (Skydive-Arena).** MiniSkydive scored 453 out of 1,000, the best among open systems, ahead of the careful same-model agent (343), Open-Skydive (227) and Freefall (200). But OpenAI's closed Skydive scored 815, far ahead. The abstract's "22.6%" improvement over Open-Skydive is measured in points on the 1,000 scale; in raw terms MiniSkydive roughly doubles its score.

**Watching video and responding (OmniInteract).** On a separate benchmark of 250 videos testing whether an assistant answers at the right moments, including speaking up unprompted when something relevant appears, MiniSkydive reached a score of 0.494 at 865 milliseconds of delay. The paper says that beats live voice-and-video models including Google's Gemini 2.5 Flash Live and MiniCPM-o 4.5 by at least 12.9%.

**What each piece is worth (ablations).** Removing one idea at a time:

- No System 2 checks: OSWorld accuracy falls from 47.5% to 21.7%.
- No System 1 reflexes: accuracy is about the same, but responses take 2.5 seconds instead of 1.1.
- No shared context (two separate models passing text notes): Skydive-Arena score drops from 453 to 268.
- No rolling memory and recall: OSWorld falls to 41.5%, Skydive-Arena to 281.
- No separate streams: Skydive-Arena falls to 369.

**It isn't tied to one model.** Wrapping smaller models (for example Qwen3.5-9B) in the same design improved them too, and sped them up by 1.0 to 2.1 times.

**Why it's convincing.** The "same brain, two designs" comparison isolates the design itself. Getting equal accuracy at more than twice the speed, with no training at all, is a strong result for something anyone can download.

## Limitations

The authors list three in their error analysis:

- **Tasks that need planning before acting.** On complex multi-cell spreadsheet formulas, acting on reflex hurts: MiniSkydive scored 29.8% versus 44.7% for the careful agent. Some jobs really do need thinking first.
- **The reflex and the checker get in each other's way on very fast tasks.** On two sub-second tasks, switching System 2 *off* raised scores a lot (for one, from 330 to 530). The background checks slow the reflexes down.
- **It can't hear music.** The audio stream is built for speech, so pitch and rhythm are lost. On music tasks, the open systems stayed below 100 out of 1,000, while OpenAI's Skydive, which hears audio directly, scored 430 and 754.
- **Noticing problems no one mentioned is still unsolved.** On a cooking-video test where the assistant should spot mistakes without being asked, every system scored near zero.

Things I'd add:

- **A big gap to the closed product remains.** 453 versus 815 on the authors' own benchmark.
- **The authors built the hardest benchmark they report.** Skydive-Arena is new and theirs, so independent tests will matter.
- **Privacy.** The design saves every timestamped screenshot and your speech to disk, and sends screens to whatever AI model you plug in, often a cloud service. That is powerful for recall and risky for passwords, client data or anything sensitive. The paper doesn't spend much time on this.
- **It's a research release.** The GitHub app is a native macOS menu-bar app, the repository is small and new, and it is not peer reviewed.

## Where this is today

### How it IS used

- **OpenAI Skydive** (launched December 14, 2026) is the commercial version of the same idea: voice plus a live screen feed, acting before you finish speaking, drawing on the screen. It runs in the ChatGPT Mac app for Pro and Business Premium users on macOS 26 or later, with weekly hour limits, and Windows is planned. OpenAI says tasks on the OSWorld 2.1 benchmark took about 2 minutes versus 11 with its earlier tool, at similar accuracy. MiniSkydive is explicitly an open exploration of Skydive, so this is the closest real-world relative, though their internals are unrelated as far as anyone outside OpenAI knows.
- **MiniSkydive itself** is open source under the Apache-2.0 license as a macOS app. It works with any vision model that speaks the common OpenAI-style interface. According to Pandaily, it also offers an MCP server and a SKILL.md skill, so coding tools like Codex, Cursor and Claude Code can use its computer control. That's a direct, as-is use, but it's days old, so real adoption is unknown.
- **Earlier open Skydive-style projects**, Freefall and Open-Skydive, exist on GitHub and served as baselines. The paper's results suggest they are much weaker.
- **SenseVoice-Small**, the default speech recognizer, is an open model from the FunAudioLLM group. Its model page says it handles 10 seconds of audio in about 70 milliseconds, 15 times faster than Whisper-Large, which is why it suits a streaming agent.

### How it ISN'T used

- **The turn-based screenshot loop is still the default for most agents.** Anthropic's computer-use tool for Claude, for example, works as a request-and-response cycle: the model asks for actions, your app runs them and sends back screenshots, and the loop repeats until the model is done. That's reliable and easy to build on, but it's exactly the "stop-motion" pattern MiniSkydive moves away from. Most products haven't switched, and for tasks where accuracy matters more than speed (or that need planning first, like spreadsheet formulas) there may be no reason to.
- **Speech-to-text-then-model pipelines are being challenged.** MiniSkydive transcribes speech into text first. Its own music results show what's lost, and OpenAI's Skydive and full-duplex models hear audio directly. Expect the open versions to move toward models that take raw audio.
- **Training special computer-use models isn't the only path.** Models built specifically for computer use (like GUI-Owl and OpenCUA) did worse here than a general model in a good harness, echoing Freehand (Day 70): the scaffolding around a strong general model can matter as much as specialized training. That said, the authors plan to pair their design with specialized models next.

### Lineage

ReAct's "think, act, look" loop (2022) -> turn-based computer-use agents that click from screenshots (Claude computer use, OpenGCUA) -> continuous, voice-driven agents that act while you talk (OpenAI Skydive, and now MiniSkydive in the open).

## Why it matters for Brendan

- **Unstall.** This is close to a blueprint for a voice-first chief of staff. A real estate agent in a car says, "Send the Elm Street listing to the Johnsons... actually, the Parkers," and expects the system to start immediately and switch without fuss. Three patterns transfer directly: cancel queued actions the moment new speech arrives; act fast on simple steps and verify afterwards ("did the email actually go to the Parkers?"); and pin the current goal while dropping idle chatter. The spreadsheet-formula failure is also a useful warning: for high-stakes steps like sending an offer or editing a contract, Unstall should plan *before* acting, not after.
- **Amelia and your relationship-memory startups.** MiniSkydive's memory is "small notepad plus timestamped archive you can query by time range." That's a clean, simple pattern for conversation memory: keep the active summary short and let the system pull up "what was said between 2:10 and 2:15" on demand. It also makes the privacy question concrete. MiniSkydive saves everything by default; a *permissioned* memory product would need to decide what gets archived, who can recall it, and when it's deleted.

## Key terms

- **Computer-use agent**: an AI that operates a computer through the screen, mouse and keyboard, like a person would.
- **Full-duplex**: listening and acting (or speaking) at the same time, like a phone call, instead of taking strict turns.
- **Barge-in**: interrupting the system mid-action by speaking, which makes it stop and listen.
- **System 1 / System 2**: fast, reflexive responses versus slower, deliberate checking; here, the same model in two modes.
- **Post-action reasoning**: acting first, then thinking while looking at the real result, instead of thinking before every action.
- **Rolling context**: a bounded "notepad" of recent, relevant turns, with older material moved to an archive that can be recalled.

## If you only have 10 more minutes

Read **Section 1 (Introduction)** with **Figure 2**, which shows the whole system in one diagram, then **Section 3.2 (System 1 and 2 coordination)**, the paper's most transferable idea. Then look at **Table 3** (OSWorld results) and **Table 6** (the ablations), and skim **Appendix E** for the case-study timelines, which make the speed tangible. Skip **Section 4** (benchmark setup details), **Appendix F** (system prompts) and most of **Appendix C** unless you're building one.

## One question to think about

MiniSkydive acts first and checks afterwards, which is fast but sometimes wrong. For an assistant acting on your behalf with other people (sending emails, booking showings, messaging clients), which actions are safe to do on reflex and fix later, and which must always wait for a moment of thought or a "yes" from you?

## Sources

- [MiniSkydive paper (arXiv abstract page)](https://arxiv.org/abs/2612.35593)
- [MiniSkydive paper (full text, HTML)](https://arxiv.org/html/2612.35593)
- [MiniSkydive code repository](https://github.com/MiG-NJU/MiniSkydive)
- [Hugging Face paper page](https://huggingface.co/papers/2612.35593)
- [Pandaily: Nanjing University MiG releases MiniSkydive](https://pandaily.com/nanjing-university-mig-miniskydive-open-source-real-time-desktop-agent)
- [The Rundown: OpenAI's Skydive runs your computer by voice](https://www.therundown.ai/articles/openai-skydive-runs-your-computer-by-voice)
- [New Atlas: OpenAI's Skydive could render your mouse and keyboard obsolete](https://newatlas.com/ai-humanoids/openai-skydive-computer-control/)
- [MindStudio: ChatGPT Skydive explained](https://www.mindstudio.ai/blog/chatgpt-skydive-overview)
- [Anthropic: Claude computer use documentation](https://platform.claude.com/docs/en/agents-and-tools/computer-use)
- [SenseVoice-Small model page (FunAudioLLM)](https://huggingface.co/FunAudioLLM/SenseVoiceSmall)
