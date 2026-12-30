---
day: 97
title: "Speak, Plan, Switch: A Benchmark and Interactive Agent Harness for Acting on Evolving User Intent"
short_title: "Speak, Plan, Switch (a robot you can interrupt mid-task without it starting over)"
authors: "Geyi Fan, Yuji Wang, Yi Su, Tong Zhang, Shilin Ma, Mu Lin, Peilang Zou, Yansong Tang (Tsinghua Shenzhen International Graduate School, Tsinghua University)"
year: 2026
link: "https://arxiv.org/abs/2612.37610"
track: "Frontier"
section: "Frontier"
tldr: "When you change your mind halfway through a robot's task, the robot has to start from the mess it already made, so this paper builds a benchmark for exactly that (Talk2Switch) and a team of small AI agents with a shared, timestamped scene memory (SHINE) that lifts a top robot model from about 10% to about 74% success on mid-task changes."
---

# Day 97: Speak, Plan, Switch: A Benchmark and Interactive Agent Harness for Acting on Evolving User Intent

Geyi Fan, Yuji Wang, Yi Su, Tong Zhang, Shilin Ma, Mu Lin, Peilang Zou and Yansong Tang, at Tsinghua Shenzhen International Graduate School, Tsinghua University. Posted to arXiv on December 22, 2026 (version 2 on December 23). It was one of the top-ranked papers on Hugging Face Daily Papers on December 28 and 29. [Read the paper](https://arxiv.org/abs/2612.37610). Track: Frontier.

**How I read it.** The arXiv full text was blocked by a fetch limit during this run, so I worked from the alphaXiv full-text page (abstract, method, results and caveats), plus two detailed paper pages (ArXivSignals and HyperAI) that reproduce the tables and ablations, and a news briefing. Numbers below come from those pages and match each other. The worked example and anything marked "my illustration" are mine, not the paper's.

## TL;DR

A robot that can be told "actually, put it in the drawer instead" halfway through a job needs more than a better motor brain: it needs a task manager, a memory of what the room looked like and when, and a checker, and this paper shows that wrapping a standard robot model in exactly that kind of scaffolding is what makes mid-task changes work.

## What it builds on

- **RT-2 (Day 21)**: the idea of a **vision-language-action model** (VLA: one model that looks at camera images, reads an instruction, and outputs robot motions). The executor here, π0.5 from Physical Intelligence, is a descendant.
- **ReAct (Day 18)** and **Chain-of-Thought (Day 17)**: language agents that reason in steps before acting. SHINE's planning, verification and recovery agents are this pattern pointed at a physical robot.
- **Whisper (Day 19)**: the baseline system transcribes speech with Whisper and hands the text to a single agent. SHINE instead uses a model that hears audio directly.
- **GPT-3 (Day 11)** and **InstructGPT (Day 16)**: the instruction-following language models that make "wording" and "planning" agents possible at all.
- On this site's frontier days: **Hi Robot**, Physical Intelligence's 2025 system, is the closest ancestor (see "Where this is today"). **AW-0 (Day 31)** and **uni-robot-agent (Day 44)** wrapped robots in agent code. **Speak When You See It (Day 66)** was about a voice AI that checks for visual proof before moving on, which is SHINE's verification idea. **Duopra (Day 68)** and **X-Live (Day 81)** were about voice AIs that keep listening while they work. **State in Plain Words (Day 95)** showed how meaning gets lost when one agent hands work to another; SHINE's "wording agent" exists to stop exactly that.

## The world before this paper

Robot models in late 2026 are good at one thing: hear an instruction, do it, from a clean start. Benchmarks like LIBERO (a standard simulated kitchen-and-tabletop test) reset the scene before every task, and top models score around 90% or more on them. Real life doesn't work that way. You say "put the bowl on the plate," and while the robot is carrying it you say "no, wait, put it in the drawer, and put the plate back where it was." Now the robot starts from a **switch state**: a bowl already in its gripper, a plate already moved, a drawer that may already be half open. Existing robot models mostly treat a new instruction as a fresh task and either ignore what they already did or get confused by it. Systems that take spoken commands mostly transcribe speech and pass the text along, without tracking the conversation's history or the physical constraints the change implies. And nobody had a benchmark that measured this at scale. The result: a strong model like π0.5, trained on LIBERO, succeeds at only **9.74%** of mid-task switches in this paper's test.

## Core ideas

### 1. A revision is a contract, not a new task

**What it is.** When a user changes their mind, the paper treats the new request as a **contract** with two parts: a **goal predicate** (a yes or no condition that says the new goal is reached, like "the bowl is in the drawer") plus **constraints** (conditions that must also be true, like "the plate is back where it started" or "do the cup first, then the bowl").

**How it works, step by step.**

1. The robot is interrupted partway through task A.
2. Whatever it did so far stays in the world. That's the switch state.
3. The new instruction is converted into a goal plus three kinds of constraints: **restoration** (put something back as it was), **preservation** (don't disturb something), and **ordering** (do things in a given sequence).
4. Success counts only if the goal and every constraint are met.

**The six kinds of revision the benchmark tests.** Direct retargeting (change the destination before grabbing), in-hand retargeting (change the destination while already holding the object), state preservation (keep something as it is), object restoration (put something back where it started), fixture rollback (undo a change to something like a drawer or stove knob), and ordered composition (do several things in a specific order).

**Analogy.** On a film set, the director says "cut, let's move the couch to the window instead, but leave the lamp exactly where it is, and reset the rug to its first-take position." The grip crew doesn't strike the set and rebuild from scratch. They start from where things are now, and the shot only works if every one of those conditions is true. That's a contract.

**Why it matters.** It gives the paper its main score. **Instruction Success Rate (Instr. SR)** counts a trial as a success only if the new goal and all constraints are met. **Target SR** only checks the goal. The gap between the two tells you how often a robot "sort of" did the right thing but broke a constraint along the way.

### 2. Talk2Switch: a benchmark for changing your mind, in action and in speech

**What it is.** A test suite with two halves.

- **LIBERO-Goal-Switch**: built on 10 LIBERO tasks. Each task can be interrupted at one of 14 different stages of execution (before grasping, mid-carry, after placing, and so on) and switched to a different goal. That gives 308 switching setups and 1,540 test episodes, with no scene reset between the original task and the switch.
- **Audio-Switch**: 370 spoken interaction cases across eight types: starting a task by voice, asking a question while the robot works ("concurrent QA"), queuing a task for later ("deferred task management"), recognizing speech that isn't a command at all, referring back to something earlier ("put it where it was at the start"), asking for clarification or confirmation, pausing and resuming, and revising the goal. It's scored by **Interaction Success Rate (Inter. SR)**: did the system take the correct task-management action or give a correct spoken answer.

**Mental picture.** Imagine a remote-controlled kitchen. You start the robot on "put the bowl on the stove." At 40% done you say "what's in the drawer?" (it should answer without stopping), then "after this, turn off the stove" (it should queue that, not do it now), then "actually, put the bowl back where it was" (it should revise). Each of those is a different kind of test case.

### 3. SHINE: a small team of agents around one robot brain

**What it is.** SHINE (Scene-memory Harness for Interaction and Non-reset Execution) is a **harness**: code and language-model agents that sit around the robot model, deciding what it should do next and checking that it worked. The robot model itself (the **executor**) just turns "the next small step" into motor commands.

**The parts, in plain English.**

1. **Ears: an omni-modal model.** Qwen-Omni (a model that takes audio directly, not a transcript) interprets what the person said.
2. **The versioned task manager.** It keeps the current task, pending tasks and paused tasks separate, and gives every task a version number. If a plan was made for version 1 of a task and the user has since revised it to version 2, the old plan is rejected instead of executed. This is what stops a robot from finishing the old instruction after you changed it.
3. **The time-indexed scene memory.** A shared log of where every object was, what it was touching, and which steps were verified as done, all stamped with time. This is how the robot can answer "put it back where it was at the start": it looks up the start.
4. **The wording agent.** It rewrites the request so that the full goal and every constraint survive. ("Put the bowl in the drawer, and keep the plate where it is" must not become "put the bowl in the drawer.")
5. **The reference binder.** It resolves references like "it," "that one" or "where it was before" to specific objects and positions in the scene memory.
6. **The planning agent.** It breaks the contract into **subgoals** (small steps like "open the drawer," "place bowl in drawer") with target coordinates.
7. **The executor.** A fine-tuned π0.5 turns each subgoal into motions.
8. **The verification agent.** After each step it checks the gripper state, object relations ("is the bowl inside the drawer?"), and stability before marking a step done.
9. **The recovery agent.** If verification fails, it asks for more observations or makes a bounded correction rather than plowing ahead.

The agent roles are run on a Qwen language model, and some stages are plain rules rather than language agents.

**Analogy.** A film director doesn't operate the camera. There's a script supervisor (scene memory: what was where in each take), an assistant director (task manager: what's shooting now, what's next, what got cut), a first AC who checks focus before every take (verification), and a camera operator (the executor). When the director says "change of plan," the AD updates the call sheet and tears up the old one. SHINE is that crew for a robot arm.

**Why separate roles matter.** In an ablation (see "What they showed"), merging all of this into one general-purpose agent drops success by about 11 points, and replacing the structured scene memory with "just look back through the raw history" drops it by about 9.

### 4. A data collector that improves itself, while the robot stays put

**What it is.** To fine-tune the executor for switching, they needed demonstrations of robots completing tasks from messy mid-task states. They generated them automatically, then let an AI improve the generator.

**How it works.**

1. A rule-based "teacher" drives a frozen robot model through contract-guided rollouts, never resetting the scene.
2. Every demonstration goes through quality filters, an independent validation check, and a human review of the video.
3. When collection fails, a **recursive self-improvement (RSI)** loop reads the failure evidence and proposes patches to the *collector's* code and notes.
4. A validation gate tests each patch before it's applied.
5. The deployed robot model is never changed by this loop, only the data pipeline.

The final dataset has 744 accepted demonstrations (616 base plus 128 harder ones), mixed 1 to 3 with original LIBERO data for 30,000 steps of fine-tuning.

**Analogy.** Instead of a film school student reshooting the same scene a hundred times, the school's AI keeps rewriting its own shot lists based on which takes got rejected in dailies, and a supervisor approves each rewrite.

## Walkthrough: one interrupted task

My illustration, built from the paper's mechanics.

1. **Start.** You say "put the black bowl on the plate." The task manager logs it as Task 1, version 1. The scene memory records the bowl's and the plate's starting positions at time 0.
2. **Mid-carry.** The robot has the bowl in its gripper. You say "actually, put it in the top drawer, and make sure the plate stays where it is."
3. **Revision.** Task 1 becomes version 2. Any leftover plan for version 1 is now stale and will be rejected.
4. **Wording.** The contract is written as: goal = bowl inside top drawer; preservation = plate at its time-0 position.
5. **Binding.** "It" is bound to the bowl currently in the gripper (the scene memory says so).
6. **Planning.** Subgoals: hold bowl, open top drawer, place bowl in drawer, release.
7. **Act and check.** After "open drawer," the verification agent confirms the drawer is open before continuing. If the drawer only opened halfway, the recovery agent requests another look and a correction.
8. **Side question.** You ask "is the stove on?" Concurrent QA: the system answers from the scene without abandoning the task.
9. **Done.** Bowl in drawer, plate unmoved. Instruction success, not just target success.

## What they showed

**Main result, simulated (LIBERO-Goal-Switch, 1,540 episodes).**

| System | Instr. SR |
| --- | --- |
| π0.5 trained on LIBERO, run directly | 9.74% |
| SHINE + fine-tuned π0.5 | **73.57%** |

SHINE's Target SR (goal only) is 81.43%, so about 8 points of the time it reached the goal but broke a constraint. It beats direct π0.5 in all six categories. The weakest is ordered composition at 33.33%. The same setup with a smaller executor, SmolVLA, still gains 56.17 points.

**Ablations: which pieces matter (Instr. SR).**

| Variant | Instr. SR |
| --- | --- |
| Full SHINE | 73.57% |
| No recovery agent | 70.78% |
| Raw history instead of structured scene memory | 64.42% |
| One unified agent instead of separate roles | 62.21% |
| Generic planner | 59.74% |
| Generic visual judge instead of the verification agent | 54.22% |

The biggest single loss comes from swapping the purpose-built verifier for a general "does this look right?" visual judge: almost 20 points. Checking each step precisely is the most important ingredient.

For the executor's training, adding subgoal labels and then target coordinates each helped (on SmolVLA: 51.88%, then 56.96%, then 60.39%).

**Speech (Audio-Switch, 370 cases).** SHINE beats a Whisper-plus-single-agent baseline on all seven scored interaction types, by 41.19 points of Inter. SR overall. The biggest wins are on goal revision and deferred tasks. Two published end-to-end spoken robot systems, ELLSA and RoboOmni, trail far behind. One honest detail: on goal revision, SHINE's Instr. SR was 88.33% versus 68.33% for the baseline, but its Target SR was slightly *lower* (88.33% versus 90.83%). The baseline reached the goal a bit more often but broke constraints far more often.

**Real robot.** On a Franka Research 3 arm, with typed (not spoken) instructions, 20 trials per category per method: average Instr. SR rose from 24.2% to 60.0%, and Target SR from 30.8% to 65.8%. Every category improved, with the biggest gain on object restoration. Fixture rollback (35%) and ordered composition (30%) stayed hardest.

**Why it's convincing.** The benchmark is large and specific, the ablations isolate each component, and the real-robot test shows the same pattern outside simulation.

## Limitations

- **The headline gain mixes two things.** The 63.83-point jump compares a plain π0.5 against SHINE plus a π0.5 that was *also* fine-tuned on switching data. The authors say the gain can't be credited to the harness alone.
- **The speech comparison isn't perfectly fair in either direction.** The Whisper baseline got oracle object coordinates and stage feedback for some steps, while SHINE had to find targets from images. The reported audio gain also doesn't account for latency.
- **Ordered, multi-step changes are still mostly unsolved** (about 33% in simulation, 30% on the real robot).
- **No runtime or cost numbers.** Running several language agents and a verifier around every step costs time and compute, and the paper doesn't say how much. For a robot in someone's kitchen, a slow reply after "stop!" is a real problem.
- **The real-robot test is small and text-only.** 120 trials per method, one arm, typed instructions; spoken real-world results are only in an appendix.
- **Tabletop scale.** Everything happens in LIBERO-style tabletop scenes. Whole-home tasks, deadlines ("do it before 6"), and finer conditions on intermediate states are left for future work.
- **No code release stated.** Only a project page is mentioned, so nobody has reproduced it yet.
- **Some ablations change several things at once**, such as the single-agent variant, which also differs in memory, control and budgets.

## Where this is today

### How it IS used

- **The executor is real and widely used.** π0.5 is Physical Intelligence's vision-language-action model from April 2025, with open weights in the openpi repository since September 2025. In October 2026 the company opened a Pi API beta for hosted fine-tuning and inference, with launch collaborators such as Actor (autonomous wheel loaders) and early users including Chef Robotics and Almond. Its newer models (π0.6, π*0.6, π0.7) exist, but π0.5 remains the newest with open weights, which is why academic papers like this one build on it.
- **The split between a "thinking" layer and a "moving" layer is the industry pattern.** Physical Intelligence's own **Hi Robot** (February 2025) used a high-level language model to interpret interjections like "that's not trash" and send revised commands to a low-level robot model. Google DeepMind's **Gemini Robotics-ER 2** (July 2026) is a reasoning model that orchestrates robot actions with task progress tracking and real-time Gemini Live API voice. SHINE is a more structured, more tested version of that same layered design.
- **Consumer robots are about to need this.** 1X's NEO, a $20,000 home humanoid that takes verbal commands, is scheduled to reach its first U.S. homes by the end of 2026, with production underway in California. Any robot in a home will be interrupted constantly. I couldn't find public details of how NEO or similar products handle mid-task revisions.
- **Voice agents have the software version of this problem.** "Barge-in" (talking over an AI) and changing your request mid-answer are standard features of real-time voice AI. What's new here is tying those changes to physical state and constraints.

### How it ISN'T used

- **No shipping product uses SHINE or Talk2Switch.** It's a week-old research result without released code.
- **The "just send a new instruction" approach is what's being replaced.** Treating each new command as a fresh task, or transcribing speech and handing it to a single general agent, are exactly the baselines that scored 9.74% and 41 points lower.
- **End-to-end "one model hears and moves" systems** (like the ELLSA and RoboOmni baselines) are an active research direction, but in this benchmark they trail far behind the modular harness. That may change as models grow, which is the long-running debate between building scaffolding and waiting for one bigger model.

### Lineage

RT-2's vision-language-action idea (2023) -> π0 and π0.5 robot foundation models (2024 to 2025) -> Hi Robot and Gemini Robotics-ER: a reasoning layer on top of a motor layer that can take corrections (2025 to 2026) -> this paper: a full harness with a versioned task manager, a timestamped scene memory and step-by-step verification, plus a benchmark for changing your mind mid-task.

## Why it matters for Brendan

- **Unstall.** A real estate agent's chief of staff gets revised in the middle of everything: "book the showing for 3, actually make it 4, and don't move the inspection." That's a contract with a goal and a preservation constraint, against a world that has already changed (the 3 p.m. invite may already be sent). SHINE's **versioned task manager** is a directly transferable idea: give every task a version, reject any plan built for an older version, and keep queued and paused tasks separate from the current one. Its biggest lesson, that a precise verifier mattered more than anything else (almost 20 points), translates to "confirm the calendar actually changed before telling the agent it's done." And Audio-Switch's eight interaction types (concurrent questions, deferred tasks, non-commands, "put it back the way it was") are a ready-made test checklist for a voice-first assistant.
- **Amelia.** SHINE's **time-indexed scene memory** is the physical version of what Amelia does for conversations: who said what, and when. The reference binder resolving "where it was at the start" is the same problem as resolving "what Sarah said before the break." If Amelia stores memory with timestamps and verified status rather than as a flat transcript, it can answer "what did we originally agree on?" the way SHINE answers "where was the bowl at time 0," and the ablation suggests structured memory beats raw history by a clear margin.

## Key terms

- **Vision-language-action model (VLA)**: one model that takes camera images and an instruction and outputs robot motions.
- **Switch state**: whatever the world looks like at the moment a task is interrupted; the new task must start from it, not from a reset.
- **Contract**: a revised request written as a goal plus restoration, preservation and ordering constraints.
- **Instruction Success Rate (Instr. SR)**: share of trials where the new goal and every constraint are met; Target SR checks only the goal.
- **Agent harness**: the code and helper agents around a model that plan, check and correct its work.
- **Time-indexed scene memory**: a timestamped log of where objects were and which steps were verified, shared by every agent.

## If you only have 10 more minutes

Read the **SHINE method section**, especially the parts on the versioned task manager, scene memory and reference binding: that's the reusable design. Then read the **ablation table**, which tells you which pieces actually pull their weight. Skim the benchmark section for the six revision categories and the eight spoken interaction types; the lists alone are useful. Skip the data-collection and RSI pipeline details and the per-category breakdown tables unless you're building a robot dataset.

## One question to think about

SHINE succeeds partly by refusing to finish a plan built for an older version of the request. But people often half-change their minds ("hmm, maybe the drawer... no, the plate's fine"). When should an assistant, in a kitchen or in a real estate agent's calendar, treat a spoken change as a real revision, when should it ask first, and when should it keep going and say nothing?

## Sources

- [Speak, Plan, Switch (arXiv abstract)](https://arxiv.org/abs/2612.37610)
- [Speak, Plan, Switch (alphaXiv full-text page)](https://alphaxiv.org/abs/2612.37610)
- [ArXivSignals paper page for 2612.37610](https://arxivsignals.io/papers/2612.37610)
- [HyperAI paper page for 2612.37610](https://hyper.ai/en/papers/2612.37610)
- [SciAI tech briefing, December 23, 2026](https://sciai.net/en/blog/2026-12-23-ai-tech-briefing/)
- [Hugging Face Daily Papers, December 29, 2026 (Trendoday mirror)](https://trendoday.com/hugging-face/papers/2026/12/29)
- [What is π0.5 and how to run it (PhysicalFleet)](https://physicalfleet.io/physical-ai-models/pi05)
- [Unite.AI: Physical Intelligence opens Pi API beta](https://www.unite.ai/physical-intelligence-opens-pi-api-beta-for-robot-foundation-models/)
- [Physical Intelligence: Hi Robot](https://pi.website/research/hirobot)
- [Gemini Robotics (Wikipedia)](https://en.wikipedia.org/wiki/Gemini_Robotics)
- [LIBERO-X: on LIBERO's near-saturated scores](https://arxiv.org/html/2602.06556v1)
- [BusinessWire: 1X launches NEO](https://www.businesswire.com/news/home/20251027434628/en/1X-Launches-NEO-The-Robot-Redefining-Life-at-Home)
- [heise: 1X to deliver Neo to U.S. customers in 2026](https://heise.de/-11287205)
