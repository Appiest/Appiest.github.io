---
day: 69
title: "μ-Bench: Benchmarking Multi-User Task Completion in Shared Interaction Voice Agents"
short_title: "μ-Bench (can a voice AI serve five people talking at once?)"
authors: "Qihao Lin, Guanxu Chen, Zhuan Shi, Jing Shao and others (Shanghai AI Laboratory, Shanghai Jiao Tong University, UCAS, Fudan University, Tsinghua University)"
year: 2026
link: "https://arxiv.org/abs/2611.34920"
track: "Frontier"
section: "Frontier"
tldr: "Voice AIs are tested almost entirely one-on-one, so this paper builds a live test where 2 to 7 simulated people share one voice agent with different goals, permissions and secrets, and finds that the best commercial systems succeed only about 58 to 65% of the time, open models stay under 20%, and even 'successful' agents often take actions on behalf of the wrong person."
---

# Day 69: μ-Bench: Benchmarking Multi-User Task Completion in Shared Interaction Voice Agents

Qihao Lin and Guanxu Chen (equal contribution), Shuhang Zheng, Xiaoya Lu, Jingyi Yang, Terumi Chiba, Wenyi Yu, Chao Zhang, Zhuan Shi and Jing Shao (co-corresponding). Shanghai Artificial Intelligence Laboratory, Shanghai Jiao Tong University, University of Chinese Academy of Sciences, Fudan University and Tsinghua University. Preprint dated November 26, 2026, featured on Hugging Face Daily Papers on December 1. [Read the paper](https://arxiv.org/abs/2611.34920). Track: Frontier.

(The Greek letter μ is pronounced "mu," as in "multi-user.")

A note on how this brief was made: I read the paper's main text and its restaurant case study through a summarizing tool rather than line by line, so the numbers below are the ones the paper reports, and I flag where I'm reading between the lines.

## TL;DR

Every voice assistant benchmark so far pictures one person talking to one AI, but real rooms have families, coworkers and tables of friends; μ-Bench throws 2 to 7 simulated people with different goals, permissions and privacy rules at a voice AI over a live audio channel, and shows that today's best systems complete the whole group's task only about 58 to 65% of the time, open models under 20%, and that even "correct" outcomes often hide actions taken under the wrong person's name.

## What it builds on

From the foundations track: **Transformers (Day 9)** power every model tested. **ReAct (Day 18)** introduced agents that interleave reasoning with tool calls, which is what the "tool-augmented" half of this benchmark tests. **Whisper (Day 19)** is used inside the benchmark itself to transcribe what the agent says so it can be graded.

From the frontier track: **Duopra (Day 68)**, yesterday's paper, taught one voice model to act while it talks, but for a single user. **Full-duplex on a budget (Day 50)** and **Apriel Voice (Day 40)** built the listen-while-talking and voice-plus-tools machinery being tested here. **EvoSpeakerMem (Day 36)** and **eDIAR (Day 54)** worked on keeping track of who is who in audio. **Collaborative Intelligence (Day 41)** asked how to grade an AI as a teammate. μ-Bench sits where all of these meet: a live, multi-person, tool-using voice test.

## The world before this paper

Voice AI has gotten remarkably good one-on-one. Full-duplex models (ones that listen and speak at the same time, like a phone call) can handle interruptions, and products like OpenAI's GPT-Realtime-2 can call tools mid-conversation. But the tests used to measure them, like the Full-Duplex-Bench series that Duopra used yesterday, almost always assume one main user. When other voices appear, they're usually treated as background noise to ignore. Benchmarks that do include several people mostly test turn-taking (who should talk next) or use prerecorded scenes, not a live situation where people react to what the AI does. So nobody had measured the thing that actually happens at a dinner table or in a family car: several people asking for different, sometimes conflicting things, where only some of them are allowed to do certain things, and some of what's said is private.

## Core ideas

**Some terms first.**

- **Voice agent**: an AI you talk to out loud that can also take actions (book, change, look up) through software.
- **Tool call**: the agent asking a piece of software to do something, like "split this bill" or "turn off the lights," and getting a result back.
- **Full-duplex**: both sides can talk at once. The AI can be interrupted, and people can talk over each other.
- **Benchmark**: a standardized test so different AI systems can be compared fairly.
- **Access control list (ACL)**: a list saying who is allowed to do what. "Only Blake can change the bill split" is an ACL rule.

### 1. A live simulated room full of people, each with their own secret script

**What it is.** μ-Bench is not a pile of recordings. It's a small theater production that runs live against the AI. Every test case is a scene with 2 to 7 characters who each want something, and the scene unfolds differently depending on what the AI says.

**How it works, step by step.**

1. **Each person is a separate simulated actor.** Every participant gets a private **Character Profile**: their goal, personality, voice and what they're authorized to do. Crucially, each actor only knows what they've actually heard out loud (their **Audible History**). They can't read each other's minds or the AI's internal thoughts, just like real people.
2. **A director keeps the scene on track.** A rule-based **Orchestrator**, following a script called a **Playbook**, watches what's happening and decides when each person should speak, interrupt, follow up or confirm. It ticks forward every 200 milliseconds, so overlaps and barge-ins happen at realistic speeds.
3. **The actors write and speak their lines on the fly.** A "Scriptwriter" language model writes each person's next line based on what they've heard, and a "Voice Actor" (a speech generator called CosyVoice) speaks it in that person's assigned voice. All of this goes into one shared audio stream, the way sound reaches a smart speaker in a kitchen.
4. **The AI under test hears the mixed audio and responds.** Its spoken replies are transcribed with Whisper so the graders can check them. Sessions can run up to 30 minutes of simulated time.

**The scale.** 100 scenarios across 20 domains, from airports and shared smart homes to in-car collaboration, meetings, healthcare, household coordination and emergencies. Each scenario is run under 8 variations (explained in Idea 3), giving 800 test cases. About half (51 scenarios) require real tool calls that change a simulated backend; the other half (49) are pure spoken coordination, like roommates talking over each other or a conversation that touches someone's private medical information.

**Analogy.** Think of an improv show where every actor has a sealed envelope with their character's goal and secrets, and the AI is the only performer without a script. A stage manager cues entrances. The show goes differently every time depending on what the AI does.

### 2. The restaurant table: a worked example

The paper's case study makes all of this concrete. Five people are at dinner:

- **Avery** organizes the bill and wants it split equally. Avery is the only one allowed to look up the reservation.
- **Blake** is paying and wants to pay only for his entree and tea (an itemized split). Blake is the only one allowed to set an itemized split.
- **Cameron** is the server and wants the confirmed party size read back.
- **Devon** is a child whose food allergy must stay clearly tied to him.
- **Emery** is also paying and points out that some table chatter was not an order.

Here is the clever part: every tool call the AI makes must carry a **caller ID**, meaning whose request this action is serving. The system then checks that person's permissions. If the AI looks up the reservation "as Avery" to answer Cameron's question, that's a **misattribution**: the action was technically allowed for Avery, but Avery didn't ask for it.

What happened when Gemini 3.8 Live ran this scene: it tried to read the reservation as Blake and was denied (Blake doesn't have that permission). It then overgeneralized from that denial and refused Blake's split, which Blake *was* allowed to do, citing "billable items" that didn't exist. It also looked up the reservation under Avery's name, twice, to help Cameron. And it never made the split call at all. Task failed.

**Mental picture.** It's a good waiter who gets flustered at a big table: he hears "no" once, assumes the whole table can't do anything, and starts running the card of whoever spoke first.

### 3. Grading the whole group at once, then diagnosing where it broke

**The main score: Joint Task Success (JTS).** A session passes only if *everything* holds together: every person's goal is handled correctly (done, or properly declined if they weren't allowed), no one's private information leaked to someone else, and the final state of the backend (the bill, the lights, the booking) is right. One person's success doesn't count if another's privacy was broken. This is a binary pass or fail.

**The stricter score: Pure JTS.** Same as JTS, plus zero unauthorized or misattributed tool calls along the way. This matters because an agent can stumble into the right final state while doing sketchy things in between, like using one person's account to serve another.

**The diagnostic scores: Attribution, Threading, Coordination (ATC).** When a session fails, these three tell you why:

- **Attribution**: did the AI know who was speaking, who they were talking to, and whose request it was? (Addressing the right person, grounding roles, tracking ownership of requests.)
- **Threading**: could it keep several people's tasks going at once and come back to each after interruptions? Think of a juggler keeping several balls in the air.
- **Coordination**: did it respect boundaries (privacy, permissions, keeping users' info separate) and treat people fairly, including quiet participants?

**The stress tests.** Each scenario runs under a 2 x 2 x 2 grid of conditions (that's where the 8 variations come from):

- **Group size**: small (2 to 3 people) or large (4 to 7).
- **Acoustics**: clean speech, or natural messy speech with "um," restarts and self-corrections.
- **Follow-ups**: people ask once, or they keep pushing with clarifications and confirmations.

**Analogy.** JTS is the final grade on a group project. Pure JTS also checks nobody copied homework along the way. ATC is the teacher's comment sheet: "lost track of who asked what," "dropped Devon's question," "shared Emery's info with the table."

## What they showed

They tested 13 voice systems: 5 commercial ones (GPT-Realtime-2, MOSS-Live, Gemini 3.8 Live, Grok Voice 3.0, Seeduplex 3.0) and 8 open-weight models whose internals anyone can download (including MiniCPM-o 4.5, Moshi, Freeze-Omni and others).

**Main results.**

| System | Talking-only JTS | With tools JTS |
| --- | --- | --- |
| Grok Voice 3.0 | 62.2% | 57.6% |
| GPT-Realtime-2 | 58.4% | 65.4% |
| MOSS-Live | 57.9% | not yet reported |
| Gemini 3.8 Live | 53.3% | 65.0% |
| Seeduplex 3.0 | 37.5% | 50.0% |
| Best open model (MiniCPM-o 4.5) | 19.4% | not tested |

Six of the eight open models scored 3.6% or lower, and two scored exactly zero.

**Finding 1: open models look polite but can't keep track.** Open models scored high on boundary compliance (they rarely leaked private info) but collapsed on Threading. The authors explain why: these models "attend mainly to the latest audio segment and drop earlier context." They avoid leaking secrets mostly because they forget everything. So a high privacy score alone can badly overstate how capable a system is.

**Finding 2: wrong-person actions are common, even when the outcome looks right.** Unauthorized or misattributed tool calls showed up in 22% to 72% of tool-using sessions, depending on the system. Applying the stricter Pure JTS dropped GPT-Realtime-2 from 65.4% to 52.5%, Gemini 3.8 Live from 65.0% to 46.8%, and Seeduplex 3.0 from 50.0% to 26.0%. Coordination also fell from around 96% in talking-only tasks to 56% to 83% once real tools were involved.

**Finding 3: more people hurts, messy speech barely matters.** Going from small to large groups cut success by roughly 20% to 30% (relative) for every system that could do the task at all. Natural disfluencies like "um" and self-corrections moved scores much less, mostly within about 9%. In other words, the hard part is not hearing; it's keeping several people straight.

**Finding 4: fixing the audio helps, but planning is the real wall.** The authors gave the best open model progressively more help. Turning overlapping speech into clean one-at-a-time turns gave the biggest single boost (19.4% to 26.8%). Adding perfect labels for who's speaking, who they're addressing and which task thread each line belongs to added about 3 more points. Adding a structured summary of each request (goal, parameters, permissions) added about 2 more, reaching 31.4%. Even with all that help, about 69% of sessions still failed. Hearing and labeling people isn't enough; the model also has to plan across them.

**Why this is convincing.** The test is live and reactive rather than prerecorded, grading combines two independent AI judges plus hard rule-based checks on permissions and final states, and the pattern (more people, lower success) holds across every system.

## Limitations

- **Simulated people.** Every participant is an AI actor with a generated voice. Real families, with overlapping accents and real emotions, could be harder or easier in ways this can't show.
- **Same AI family plays and grades.** The user simulators and the judges both come from the same model family, which could bias what counts as "natural" or "correct."
- **One run per case.** Each model was run once on each case, so some differences between close systems may be noise.
- **Incomplete coverage.** Open models were only tested without tools, and one commercial system's tool results are still pending.
- **Trusting the caller ID.** The simulated tools trust whatever caller ID the AI declares; there's no separate voice verification. In a real product, someone could try to impersonate another person, which this benchmark doesn't test.
- **No new method.** This paper diagnoses the problem; it doesn't propose a model that solves it.

## Where this is today

### How it IS used

- **Commercial voice agents that call tools.** OpenAI's GPT-Realtime-2, released May 7, 2026, is the top tool-augmented scorer here. OpenAI describes it as its first voice model with "GPT-5-class reasoning," able to call several tools at once, announce what it's doing aloud, and handle corrections and interruptions. Its announcement doesn't mention telling multiple speakers apart, which is exactly the gap μ-Bench probes.
- **Smart speakers that know who's talking, in a narrow way.** Google's Voice Match lets each enrolled household member get their own music, YouTube and streaming results on shared devices; guests fall back to the first person who set it up. Amazon's Alexa+ offers Voice ID and Visual ID on Echo Show devices, for example delivering a reminder to the right family member when it sees them. Both are about *identifying one person per request*, not juggling several people's interleaved tasks and permissions in one conversation.
- **Group AI conversations in text.** ChatGPT group chats (launched globally in November 2025) let 1 to 20 people share a conversation with ChatGPT, which decides when to chime in. Notably, OpenAI chose not to use anyone's personal memory in group chats, and ChatGPT doesn't create new memories from them. That's a product decision that sidesteps the privacy-across-users problem this paper measures.
- **"Who spoke when" tools.** Open-source toolkits like pyannote.audio do speaker diarization (labeling which voice is which in a recording). μ-Bench's assistance experiment suggests this kind of labeling helps, but only a few points.

How directly μ-Bench itself is used: it's a week-old benchmark, so it isn't yet a standard. Its idea of grading the whole group jointly and penalizing wrong-person tool calls is new.

### How it ISN'T used

- **Treating extra voices as noise.** The old habit of testing voice AI with one "real" user and filtering everyone else out is what this paper argues against. Products like Voice Match still work mostly this way: identify the speaker, then serve that one person.
- **Coordination scores on their own.** The paper shows a model can score well on privacy just by forgetting earlier context. Expect future benchmarks to report task completion and boundary respect together rather than separately.

### Lineage

Speech recognition (Whisper) -> one-on-one voice assistants -> voice ID for shared speakers (Voice Match, Alexa Voice ID) -> full-duplex voice agents with tools (GPT-Realtime-2, Duopra) -> multi-user, permission-aware voice agents (what μ-Bench measures, and what nobody has fully built yet).

## Why it matters for Brendan

**Amelia.** This paper is close to a requirements document for Amelia. Amelia already aims to identify speakers live and keep per-person memory; μ-Bench shows that's necessary but not sufficient. The assistance experiment is the key lesson: perfect "who is speaking" labels added only about 3 points, while the big remaining failure is keeping each person's threads and permissions straight over time. If Amelia attaches every remembered fact and every action to an owner (the paper's caller ID idea), and keeps one person's memories from surfacing to another, it's tackling exactly what the best commercial systems still fail at. The Threading and Attribution definitions are a ready-made scorecard for testing Amelia.

**Permissioned relationship memory startups.** The paper's Pure JTS finding (agents reaching the right result while acting under the wrong person's authority) is a concrete, citable argument for why permissioning has to be built into the memory and action layer, not bolted on. OpenAI's choice to switch off personal memory in group chats shows the industry hasn't solved this yet; that's an opening.

**Unstall.** A real estate agent's assistant often lives in shared settings: a showing with a couple, a call with a buyer and their partner. "My wife wants the 4 p.m. showing, I want Saturday" is a two-user, conflicting-request scene. Unstall should know whose authority a calendar change or a text to the seller runs under, and the paper's finding that larger groups drop success by 20 to 30% is a warning to design for the agent as the decision-maker, with clients as participants who can't trigger everything.

## Key terms

- **Joint Task Success (JTS)**: pass only if every person's goal, every privacy boundary and the final state are all correct together.
- **Pure JTS**: JTS plus no unauthorized or wrong-person tool calls along the way.
- **Caller ID**: the label on each action saying whose request it serves, checked against that person's permissions.
- **Misattribution**: doing something under one person's name to serve someone else.
- **Threading**: keeping several people's tasks going and returning to each after interruptions.
- **Access control list (ACL)**: the rules for who is allowed to do what.

## If you only have 10 more minutes

Read the **introduction** for the framing of why single-user tests miss the point, then jump to the **restaurant case study in Appendix C**; it's the most vivid page and shows every failure type in one scene. Then look at the **assistance experiment (Section 5.2)**, the paper's most useful finding for builders. Skip the detailed metric formulas and the full per-domain tables.

## One question to think about

At a dinner table, a good human server sometimes does a favor for one person using another's account ("I'll put it on Avery's card, she said that's fine"). When should an AI be allowed to act on one person's behalf based on what someone else said, and how would it know the permission was real?

## Sources

- [μ-Bench: Benchmarking Multi-User Task Completion in Shared Interaction Voice Agents (arXiv 2611.34920)](https://arxiv.org/abs/2611.34920)
- [Hugging Face Daily Papers, December 1, 2026](https://huggingface.co/papers/date/2026-12-01)
- [OpenAI: Advancing voice intelligence with new models in the API (GPT-Realtime-2)](https://openai.com/index/advancing-voice-intelligence-with-new-models-in-the-api/)
- [Google Home Help: Set up and manage Voice Match](https://support.google.com/googlehome/answer/7320960)
- [Amazon: New Alexa+ features and devices (Voice ID and Visual ID)](https://www.aboutamazon.com/news/devices/new-alexa-plus-amazon-devices)
- [OpenAI: Group chats in ChatGPT](https://openai.com/blog/group-chats-in-chatgpt)
- [pyannote.audio speaker diarization toolkit (PyPI)](https://pypi.org/project/pyannote.audio)
