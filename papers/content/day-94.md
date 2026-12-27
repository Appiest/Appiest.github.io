---
day: 94
title: "Self-Managing Agent Teams Achieve Collective Intelligence"
short_title: "SMAT (AI teams with no boss, where any member can hire, pause or retire teammates)"
authors: "Xinglang Zhang, Hang Li, Donglin Bai, Yiqiu Guo, Xueting Han, Jing Bai (Microsoft Research Asia, Huazhong University of Science and Technology, Fudan University)"
year: 2026
link: "https://arxiv.org/abs/2612.34628"
track: "Frontier"
section: "Frontier"
tldr: "Instead of a fixed team or a boss agent handing out work, SMAT lets every AI agent on a team recruit, pause, wake or retire teammates and edit a shared notice board, and these self-organizing teams beat bigger fixed teams and boss-led teams on hard software benchmarks at lower cost, even growing to 147 agents to build a logic solver from scratch in three hours."
---

# Day 94: Self-Managing Agent Teams Achieve Collective Intelligence

Xinglang Zhang, Hang Li, Donglin Bai, Yiqiu Guo, Xueting Han and Jing Bai, from Microsoft Research Asia, Huazhong University of Science and Technology and Fudan University (the paper does not say which author is at which). Posted to arXiv on December 21, 2026, and one of the most upvoted papers of the month on Hugging Face Daily Papers. It is a preprint, so it has not been peer reviewed. [Read the paper](https://arxiv.org/abs/2612.34628). Track: Frontier.

**How I read it.** I read the arXiv HTML version (main text, results tables and the parts of the appendix my tool could reach; the end of the appendix, including full details of the solver experiment, was cut off), plus summaries from alphaXiv, HyperAI and an AgentsMCP blog post. Analogies, the walkthrough and anything marked "my illustration" are mine.

## TL;DR

An AI team works better when organizing the team is everyone's job, not one boss's: give every agent the power to hire, pause and retire teammates and to clean up a shared notice board, and the team grows, shrinks and reshapes itself to fit the work.

## What it builds on

- **GPT-3 (Day 11)** and **InstructGPT (Day 16)**: each team member is a large language model that follows instructions.
- **ReAct (Day 18)**: each member is an "agent" in the ReAct sense, a model that loops between thinking and taking actions (running code, reading files). SMAT adds a new kind of action: actions that change the team itself.
- **RAG (Day 14)**: the shared board works like a small retrieval system. Agents search it and the matching notes get pasted into their context.
- On this site's frontier days: **DynaFlow (Day 34)** had a manager agent design the team plan; SMAT removes the manager. **Herding (Day 29)** and **More Agents, More Echo (Day 83)** showed AI teams going wrong when agents copy each other or drown out the one who knows. **CoworkOS (Day 43)**, **Collaborative Intelligence (Day 41)** and **ORGWorld (Day 75)** asked how AI works as a coworker. SMAT is a direct attempt at making an AI team that is more than the sum of its members.

## The world before this paper

Teams of AI agents are everywhere in late 2026, especially for coding, and almost all of them are organized one of two ways. Either a **designer fixes the team in advance** ("you are the planner, you are the coder, you are the tester," always four of them), or an **orchestrator** (a lead agent) breaks the job into pieces and hands them out, then stitches the results together. Both work on short jobs. On long jobs, measured in hours, they break down. A fixed team can't add a specialist when an unexpected problem appears, or send idle members home. An orchestrator becomes a bottleneck: it has to understand everything, and the workers can only see their slice. And teams that share notes tend to drown in **stale notes**: an agent posts "I'm working on the audio encoder," finishes or gives up, and others keep reading that claim for hours. The surprising, persistent result was that running many agents *independently* and keeping the best result was often as good as a team. The authors' question: what would make a team genuinely smarter than the same money spent on independent runs?

## Core ideas

### 1. Organizing is everyone's job: four team operations any member can use

**What it is.** In SMAT, every member can do four things to the team itself, on top of their normal work:

| Operation | What it does |
| --- | --- |
| **Recruit** | Add a new teammate. The recruiter writes a **handoff note** (what the new member should do and why) and chooses whether the recruit starts with a copy of the recruiter's own memory of the task so far, or starts fresh. Recruits have exactly the same powers, so they can recruit too. |
| **Wait** | Pause yourself, for example while waiting for a teammate to finish something you depend on. A waiting member makes no model calls, so it costs nothing, but it keeps its memory. |
| **Wake** | Resume a waiting teammate (or yourself, when your wait timer runs out). |
| **Retire** | Leave the team for good. Your finished work and notes stay; any tasks you had claimed are released so someone else can take them. |

**A term to define.** Each agent has a **private context**: the running transcript of everything it has read and done, which is what the language model "sees" each time it decides the next step. Copying this to a recruit is like handing a new hire your full notebook rather than a one-line brief.

**How it works, step by step.**

1. The run starts with one member and the task description.
2. That member starts working. When it sees the job is big, it recruits teammates, each with a handoff note ("you build the video encoder").
3. Those recruits may discover their piece is big too, and recruit their own helpers.
4. A member that is blocked can wait; whoever finishes the blocking piece wakes it.
5. When a member's piece is done and nothing else needs it, it retires.
6. A **harness** (the software that runs the agents, here GitHub Copilot's command-line tool for most tests) only enforces limits like total budget and time, and carries out whatever operations members choose. The models themselves decide the team's shape.

**Analogy.** A film crew where anyone can call in help. The sound recordist realizes the location is noisy and brings in a boom operator; the boom operator brings in a second when the scene moves outdoors; the gaffer goes home once lighting is locked. Nobody waits for the producer to approve every hire, and the crew size follows the shoot.

**Why no boss?** A boss has to understand everything to divide it well. The member closest to a problem usually understands it best. Spreading the power to organize puts the decision where the knowledge is.

### 2. A shared board everyone can edit, so the team's knowledge stays current

**What it is.** The team shares a searchable **board** of notes: findings ("the test suite needs flag X"), plans, progress updates and **claims** ("I'm taking the AAC audio encoder"). Any member can **post**, **search**, **edit** in place and **delete** notes. Crucially, members are expected to fix or withdraw notes that are out of date, including other people's.

**How it works.**

1. When a member searches, the latest versions of matching notes are added to the end of its private context.
2. The authors deliberately do *not* reach into members' private contexts and rewrite them. Doing so would break the **KV cache**, a speed-up where the model reuses its earlier processing of an unchanged transcript; changing old text forces it to reprocess everything, which costs more. So new information is only ever *appended*.
3. Because notes can be edited and deleted, a search returns what is true now, not everything anyone ever said.

**Analogy.** A production office whiteboard versus a group chat. In a group chat, "I've got the permits" from Tuesday is still sitting there on Friday after the plan changed, and new people scroll up and believe it. On a whiteboard, someone wipes it off and writes the new plan.

**The evidence it matters.** In the comparison team (a fixed 32-agent team called Agensh, whose old claims stay searchable), agents retrieved outdated task claims **484 times** across five projects. SMAT agents retrieved **zero**, while only editing a few percent of notes. In an **ablation** (turning one feature off to see how much it mattered), removing the board-management abilities cost SMAT several points on the FFmpeg task (47.35% vs 51.07%).

### 3. The team reshapes the work, not just the headcount

This is the paper's argument for *why* self-management produces "collective intelligence" (a group doing better than its members could separately).

**Team size follows the work.** Peak team size ranged from 9 to 31 across tasks. On one program (Ctags), the team grew to 19 within 20 minutes, then shrank to 5 after an hour as the remaining work narrowed. On FFmpeg (the huge video-processing library), it peaked at 31, and at minute 106 a member recruited an audio specialist when it noticed a gap.

**Members fill gaps nobody assigned.** In one FFmpeg run, a member noticed that both the MPEG-4 video encoder and the AAC audio encoder were missing and recruited two teammates to build them. Neither baseline team filled both gaps; only SMAT's rebuilt FFmpeg produced a video with sound by default.

**Members create structure for others.** In another run, a member (called A3 in the paper) proposed a plugin convention and built a shared interface. Thirteen later members used it to add 19 audio plugins. That is a teammate changing *how* the work is divided, which a fixed plan can't do.

**Analogy.** A good startup team isn't just more people doing assigned tickets. Someone notices nobody owns onboarding and hires for it; someone builds an internal tool that makes everyone else faster. SMAT shows AI agents doing small versions of both.

## Walkthrough: one self-managing run

My illustration, in the style of the paper's FFmpeg case.

1. **Start.** Member A1 gets the task: rebuild a media-conversion tool from its documentation and a working copy of the program, with no internet.
2. **First recruits.** A1 reads the docs, posts a plan on the board, and recruits four teammates: container formats, video decoding, video encoding, command-line options. It gives the video encoder recruit a copy of its context (so it knows the plan in detail) and the others fresh starts with handoff notes.
3. **Claims.** Each recruit posts a claim on the board ("A4: taking MPEG-4 encoding").
4. **Second-level recruiting.** A4 finds encoding has three hard sub-parts and recruits two helpers of its own.
5. **Waiting.** The command-line member needs the encoder's interface before it can finish, so it posts a note and waits. It costs nothing while paused.
6. **Wake.** When A4 posts "encoder interface ready," it wakes the command-line member.
7. **Gap-filling.** Testing, a member sees outputs have no sound, searches the board, finds no one owns audio, and recruits an audio member.
8. **Cleanup.** A member that gave up on an approach edits its old claim to "withdrawn: approach X doesn't pass tests, see note 41," so nobody repeats it.
9. **Retiring.** Finished members retire; their claims are released and the team shrinks.
10. **End.** At the time or budget limit, the shared code is scored against hidden tests.

## What they showed

All runs used OpenAI GPT-6 family models (GPT-6.2 and 6.1 "sol" variants through GitHub Copilot's CLI or the open mini-swe-agent harness; GPT-6.3 Astra for the solver). Three benchmarks:

- **ProgramBench**: rebuild a real program from scratch using only the working program and its documentation, no internet. They used the five hardest of 200 tasks: FFmpeg, PHP, GROMACS (molecular simulation), Pandoc (document converter) and Ctags. Score: share of hidden tests passed.
- **SWE-sweep**: find and fix 948 hidden bugs across five real codebases, with no bug reports telling you where they are.
- **Terminal-Bench 4.1**: multi-step tasks in a live command-line environment (56 of 66 tasks).

**ProgramBench, overall pass rate.**

| Setup | Pass rate |
| --- | --- |
| Single agent, 24 hours | 51.66% |
| Best of 16 independent runs | 47.80% |
| Union of 16 independent runs (pool every test any run passed) | 63.04% |
| Boss-led team (Copilot native subagents), 24 hours | 55.84% |
| Fixed team of 4 / 16 / 32 (Agensh), 3 hours | 45.17 / 60.65 / 64.14% |
| **SMAT, 3 hours** | **73.05%** (71.40% when held to the 16-run budget) |

"Union@16" is a generous baseline: it gives credit for every test that *any* of 16 separate runs passed, as if you could magically combine them. SMAT beat it on four of five programs, the exception being GROMACS (which the authors blame on a flaw in that task's specification). The most dramatic gap was FFmpeg: 52.32% vs 18.68%. Against the 32-agent fixed team, SMAT was about 9 points better at about 43% lower cost, with an average of only about 16.5 members. Within 75 minutes, SMAT already beat both a single agent and the boss-led team that had run for 24 hours.

**SWE-sweep, fix rate.** SMAT 11.60%, vs 9.07 to 9.60% for "mini-swarm" teams, 9.49% for 20 agents run one after another, and 5.38% for the union of 20 independent runs. Note how low all of these are: finding bugs with no hint where they are is very hard.

**Terminal-Bench 4.1, accuracy.** SMAT 68.45%, vs 58.93% for the fixed team and 65.48% for the best-of-several independent attempts (pass@k), at lower cost than both, according to the authors.

**The headline stunt: an SMT solver.** An **SMT solver** (Satisfiability Modulo Theories) is a program that decides whether a big set of logical and mathematical constraints can all be true at once; chip designers and software-verification tools rely on them, and there is an annual competition, SMT-COMP. Starting from an empty folder, SMAT grew to **147 active members in under 19 minutes** (50 of about 150 members recruited someone), wrote roughly 125,000 lines of code in three hours, and in the authors' own local test outscored all five SMT-COMP 2026 track winners on the shared problem categories.

**Why it's convincing.** The baselines are strong and varied (boss-led, fixed decentralized, independent runs with generous pooling), costs are tracked, the gains show up on three different benchmarks, and the case studies show concrete mechanisms (gap-filling, stale-claim cleanup, shared interfaces) rather than just a number. The surprising part is that a team of about 16 self-organizing agents beat a fixed team of 32.

## Limitations

What the authors say:

- **The solver result is a local test**, not an official competition entry.
- **Benchmarks measure individuals.** Most existing benchmarks reward one agent being smart; they call for open-ended tasks that need dividing work and building on others' progress.
- **Organizing skill depends on the model.** Agents have to learn when to recruit versus just do the work themselves, and current models were never trained for that; it's judged only by team outcomes.
- **Credit is unsolved.** The member who built the plugin interface enabled 19 other plugins; per-member output metrics miss that.

What others and I would add:

- **The solver comparison used a much shorter time limit** than the official competition (per the AgentsMCP write-up, 10 seconds per problem versus the official 1,200), and the team trailed badly on one track. Treat "beat the champions" as a striking demo, not a fair contest.
- **One model family only.** Every run used OpenAI models inside Microsoft tools. Mixed teams (say, Claude plus GPT) and smaller open models were not tested.
- **Some numbers don't add up.** The paper's text claims some cost savings that its own tables don't clearly show (for SWE-sweep the table lists SMAT at $232 vs $171 for the comparison it supposedly beats on cost). The accuracy gains look solid; read the cost claims with care.
- **Runaway risk.** Unlimited recruiting can spiral in cost, and letting any agent delete shared notes without a history weakens accountability. The harness's budget limits are doing a lot of quiet work.
- **No code yet.** At the time of the AgentsMCP post, the promised code link returned an error, so nobody has reproduced this.
- **Coding only.** Every test is software. Whether self-management helps on research, writing or design work is open.

## Where this is today

### How it IS used

- **Multi-agent coding is a mainstream product category.** **Claude Code** has "agent teams" (experimental, off by default as of spring 2026): one session is the team lead that coordinates through a shared task list, and teammates in their own context windows can message each other directly. **GitHub Copilot's CLI** has native subagents, which is exactly the boss-led baseline in this paper.
- **Many tools run agents in parallel without real coordination.** A 2026 roundup of orchestrators describes Claude Squad, Conductor, Kilo Code, dmux and OpenAI Codex cloud tasks as running separate agents in separate copies of the code, each on its own task. That is roughly the "independent runs" baseline SMAT beats.
- **Shared boards are appearing.** Tools like amux have agents claim tasks from a shared kanban board, and AgentsMCP sells a curated shared board with task locks, an audit log and human checkpoints. These are close cousins of SMAT's board, usually with more human control.
- **Frameworks for builders.** Microsoft folded AutoGen and Semantic Kernel into the **Microsoft Agent Framework** (announced October 2025), which supports multi-agent workflows and the Magentic-One orchestrator; LangChain/LangGraph offer "handoffs" between agents. These mostly assume a designer or orchestrator decides the structure.

### How it ISN'T used

- **Fully self-managing teams are not in any product I could find.** Shipping systems keep a lead agent or a human in charge of who joins. SMAT is research, with no released code.
- **Fixed role-play teams are fading.** The early 2023 to 2024 pattern of hard-coded personas (a "CEO" agent, a "CTO" agent, a "tester" agent) has largely given way to a lead agent spawning helpers as needed. SMAT pushes the same direction one step further by letting *every* member do the spawning.
- **Bigger is not automatically better.** Like Day 29 and Day 83, this paper shows that just adding agents (the fixed 32-member team) gives diminishing returns. The win comes from structure and fresh shared knowledge, not headcount.

### Lineage

ReAct agents (2022, one model thinking and acting) -> fixed role-play teams (2023, assigned personas) -> orchestrator and subagents (2024 to 2026, Claude Code, Copilot, Agent Framework) -> SMAT (2026): every member can reshape the team and curate shared knowledge.

## Why it matters for Brendan

- **CoMinds.** You match students into interdisciplinary hackathon teams up front. SMAT is evidence that the starting lineup matters less than giving the team cheap, legitimate ways to *re-staff itself*: notice a missing skill and pull someone in mid-event, or let someone step out cleanly. A CoMinds feature where a team can post "we need a sound designer for 2 hours" and recruit from a pool, with a live claims board, is basically SMAT for humans. The stale-claims finding (484 vs 0) also maps directly to hackathons, where "I'm on the backend" from hour 1 is often false by hour 10.
- **Arbor.** Arbor is a marketplace where agents bid for work. SMAT's "recruit" is a hiring decision made by one agent with no price attached, and its authors say credit assignment is unsolved. A market is one answer to both: an agent that wants help could post the handoff note as a job, and contributions like A3's shared interface could earn ongoing credit. If self-managing teams become real, they will need exactly the kind of protocol Arbor is building to decide who joins and who gets paid.

## Key terms

- **Orchestrator**: a lead agent that splits a job into parts, assigns them and combines the results.
- **Self-managing team**: a team where every member, not a boss, can change who is on the team (recruit, wait, wake, retire).
- **Shared board**: a searchable set of notes, plans and claims that every member can post to, edit and delete from.
- **Claim**: a note saying "I'm working on this," used to avoid duplicate work; dangerous when it goes stale.
- **Private context**: an agent's own running transcript, which is what the model sees when it decides what to do next.
- **Ablation**: turning off one part of a system to measure how much that part contributes.

## If you only have 10 more minutes

Read **Section 2 (Self-Managing Agent Teams)** for the four operations and the board, it is short and the clearest statement of the idea. Then read **Section 5 (How Does Self-Management Unlock Collective Intelligence?)** for the FFmpeg gap-filling story, the plugin-interface story and the 147-agent solver. Skim the ProgramBench table in Section 3.2. Skip Terminal-Bench details and the related-work section.

## One question to think about

SMAT's agents recruit freely because the harness quietly caps the total budget. In a human team, or a marketplace like Arbor, recruiting someone costs real money and attention. Would self-management still work if every recruit had a price, or would agents (and people) start hoarding work to avoid paying for help?

## Sources

- [Self-Managing Agent Teams Achieve Collective Intelligence (arXiv abstract)](https://arxiv.org/abs/2612.34628)
- [Self-Managing Agent Teams Achieve Collective Intelligence (arXiv HTML)](https://arxiv.org/html/2612.34628)
- [alphaXiv page for the paper](https://www.alphaxiv.org/abs/2612.34628)
- [HyperAI summary of the paper](https://hyper.ai/en/papers/2612.34628)
- [OpenTrain summary (code availability)](https://www.opentrain.ai/papers/self-managing-agent-teams-achieve-collective-intelligence--arxiv-2612.34628/)
- [AgentsMCP: why self-managing agent teams still need a curated shared board](https://agentsmcp.ai/blog/microsoft-smat-self-managing-agent-teams-shared-board)
- [Hugging Face Daily Papers, December 2026](https://huggingface.co/papers/month/2026-12)
- [Shipyard: Claude Code multi-agent (subagents and agent teams)](https://shipyard.build/blog/claude-code-multi-agent/)
- [amux: Best multi-agent coding orchestrators in 2026](https://amux.io/blog/best-multi-agent-orchestrators-2026/)
- [VentureBeat: Microsoft retires AutoGen and debuts Agent Framework](https://venturebeat.com/orchestration/microsoft-retires-autogen-and-debuts-agent-framework-to-unify-and-govern)
- [LangChain docs: multi-agent handoffs](https://docs.langchain.com/oss/langchain/multi-agent/handoffs)
