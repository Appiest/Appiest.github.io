---
day: 88
title: "COOK-E: Beyond Solo Tasks, Towards Human-Robot Collaboration in Long-Horizon Kitchen Tasks"
short_title: "COOK-E (robot teammates that slow you down)"
authors: "Jin Hyeon Kim, Seonghu Jeon, Yuke Zhu, Danfei Xu, Jiajun Wu, Marc Pollefeys, Seungryong Kim, Yunsung Lee and others (KAIST, Seoul National University, MAUM.AI, Georgia Tech, UT Austin, Stanford, ETH Zurich and others)"
year: 2026
link: "https://arxiv.org/abs/2612.27404"
track: "Frontier"
section: "Frontier"
tldr: "When today's best AI models control a robot arm as a person's cooking partner, the pair finishes kitchen tasks slower than the person would alone, because the robot fumbles, gets in the way and thinks too slowly, while a human steering the same robot remotely makes the team faster."
---

# Day 88: COOK-E: Beyond Solo Tasks, Towards Human-Robot Collaboration in Long-Horizon Kitchen Tasks

Jin Hyeon Kim, Seonghu Jeon and 21 co-authors, including Yuke Zhu (UT Austin), Danfei Xu (Georgia Tech), Jiajun Wu (Stanford), Marc Pollefeys (ETH Zurich), Seungryong Kim and Yunsung Lee. Groups include KAIST, Seoul National University, MAUM.AI, Georgia Tech, UT Austin, Stanford and ETH Zurich. Posted to arXiv around December 16, 2026, and in the top 10 on Hugging Face Daily Papers on December 18. It is a preprint, so it has not been peer reviewed. [Read the paper](https://arxiv.org/abs/2612.27404). Track: Frontier.

**How I read it.** I read the full paper on arXiv, including the appendices. The numbers below come from it. The analogies, worked examples and anything marked "my arithmetic" or "my illustration" are mine. One disclosure: two of the AI models tested are Claude models, the same family I belong to. They did not come out ahead.

## TL;DR

Put the smartest AI models in charge of a robot arm and ask them to cook *with* a person, and the person ends up slower than if they had worked alone. The robot is not just unhelpful; it actively gets in the way.

## What it builds on

- **The Transformer (Day 9)** and **GPT-3 (Day 11)**: the large language models that act as the robot's brain here.
- **CLIP (Day 15)**: linking images and words, so a model can look at a camera feed and understand the scene.
- **ReAct (Day 18)**: the look, think, act loop. Each robot decision here is one turn of that loop.
- **RT-2 (Day 21)**: the first well-known **vision-language-action model**, a model that takes in images and an instruction and outputs robot movements directly. Two newer models of that kind are tested here.

## The world before this paper

Robot demo videos are everywhere: arms folding laundry, wiping counters, making coffee. Almost all of them show a robot working *alone*. The tests researchers used for robots working *with* people had four blind spots. Many had no human at all. Some used a scripted fake human who always does the same thing. Many simplified the job, for example by letting the robot pick from ready-made skills like "pick up the bread" instead of actually moving its arm. And nearly all of them paused the world while the AI thought, which hides one of the biggest real problems: a model that takes 10 seconds to decide is useless when a person is reaching for the same plate. So nobody had a fair answer to a simple question: is a robot partner actually helpful yet?

## Core ideas

### 1. A kitchen built to test teamwork, not solo skill

**What it is.** COOK-E (short for COllaborative Open Kitchen-Evaluation) is a **benchmark**, meaning a standard set of tests that lets different systems be compared fairly. It has five cooking tasks, each designed to stress a different kind of teamwork. A person and a two-armed robot share one tabletop and can both see the recipe.

**The five tasks.**

1. **Sandwich** (11 steps): layers must go on in order. Put the cheese on too early and someone has to fix it. This tests **sequential** work, where each step depends on the last.
2. **Canapé** (18 steps): six small snacks on three shared plates, built from separate stations. This tests **parallel** work, where both partners should be busy at once.
3. **Fruit Skewer** (20 steps): threading fruit onto sticks. This tests **fine manipulation**, delicate hand work, and whether the robot knows what it is bad at.
4. **S'mores** (18 steps): marshmallows must come off the heat after 40 seconds of toasting and before they fall at 70. This tests **time pressure**.
5. **Cleanup** (10 steps): one brush and one towel, shared. This tests **shared resources**, where you have to take turns.

**Analogy.** Most robot tests are like a solo cooking audition. COOK-E is a shift on a busy restaurant line. Being a good cook alone does not make you a good line cook. You also have to stay out of the way, hand things over, and move fast.

### 2. A simulated human who actually reacts

**What it is.** You cannot run hundreds of trials with real people, so the authors built an **adaptive human simulator**: a virtual full-body person who makes decisions and responds to what the robot does.

**How it works, step by step.**

1. A **state engine**, an ordinary rule-based program, keeps score of the kitchen: what is done, what can be started, what is blocked, and what needs repairing.
2. Every few seconds, an AI model (Qwen3.5-27B) acting as the human's brain looks at four camera views, the recipe, the conversation so far and that score sheet.
3. It picks an action: start a step, keep going, or wait. It can also send the robot a short message, up to 20 words, like "Can you move your arm?"
4. Its virtual body then carries out the move in 3D. Because the body takes up real space, the robot can physically block it.
5. If the robot is in the way, the human asks it to move. If that does not work, the human eventually gives up on that step and does something else.

**Was it realistic?** Twenty lab members watched replays and judged the simulated human's choices sensible 81% of the time and its replies to the robot appropriate 92% of the time.

**Analogy.** It is like a flight simulator with an AI co-pilot who has opinions, instead of a cardboard cut-out in the other seat.

### 3. Two switches: thinking time and talking

**What it is.** Every test can run with two settings switched on or off.

- **Latency-free vs. latency-aware.** **Latency** is the delay between asking a model something and getting its answer. In latency-free mode, the world freezes while the robot thinks, like pausing a video game. In latency-aware mode, the clock keeps running, just like real life.
- **Communication on vs. off.** With it on, the human and robot can message each other. With it off, they must coordinate just by watching.

**How the robot is controlled.** Each of the four frontier models (GPT-6 Astra, Gemini 4 Argon, Claude Opus 5.5 and Claude Fable 5.2) gets photos from three cameras and is asked for one decision every 2 seconds. Its only tool is "move my hand(s) here": an exact position and angle for each gripper, plus how open the gripper should be. A planner then works out the joint movements. There are no shortcuts like a ready-made "pick up bread" button. The two vision-language-action models (π0.5 from Physical Intelligence and MolmoAct 2) instead output joint movements directly, a second at a time.

**Worked example: why speed matters (my arithmetic, from the paper's numbers).** The robot is supposed to decide every 2 seconds, which is 30 decisions per minute. The frontier models took a median of 5 to 24 seconds per decision, so in real time they managed only about 6 to 8 per minute. Now picture the S'mores task: a 30-second window to pull a marshmallow off the fire. A robot that sees the marshmallow, thinks for 24 seconds, then reaches for where things *used to be*, has burned most of that window on one thought.

### 4. Measuring help the way a teammate would

**What it is.** Finishing the task is not enough. A helper who makes you do more work is not helping. So the paper uses six measures, all compared against one person working alone.

- **Team efficiency (S)**: how fast the team makes progress. It is scaled so that one person alone scores **0** and two people together score **1**. Below 0 means the team is *slower than the person alone*.
- **Human burden (B)**: how much active work the person does. Alone is 1.0. With a second human it drops to 0.57. Above 1.0 means the robot is *making more work*.
- **Human delay (W)**: time the person spends blocked, waiting or fixing the robot's mistakes.
- **Robot contribution (C)**: the share of steps the robot actually completed.
- Also: whether the job got done in time, and how long each robot decision took.

**Worked example (my illustration, simplified).** Say a person alone makes the sandwich in 100 seconds, and two people do it in 60. The second person saves 40 seconds, and that gap is what counts as "1". A team efficiency of -2.28 means the robot team is off by about 2.28 of those gaps in the *wrong* direction: roughly 90 seconds slower than the person alone. (The real measure uses the area under a progress curve, not just finish time, so this is only a rough picture.)

## What they showed

Five runs per task per setting, in simulation. Selected results:

| Partner | Team efficiency (0 = alone, 1 = two people) | Human burden (1 = alone) | Steps robot did |
| --- | --- | --- | --- |
| Two humans | 1.00 | 0.57 | n/a |
| GPT-6 Astra, no lag | -2.28 | 1.26 | 9.9% |
| Claude Fable 5.2, no lag | -2.32 | 1.29 | 13.3% |
| Claude Opus 5.5, no lag | -3.06 | 1.29 | 8.0% |
| Gemini 4 Argon, no lag | -2.60 | 1.30 | 10.6% |
| Same four, real-time lag | -2.14 to -3.39 | 1.25 to 1.29 | 0.1% to 2.1% |
| π0.5 (robot model), no lag | -0.36 | 1.06 | 0% |

**On average, every AI partner made the team slower than the person alone.** Across the four frontier models, five tasks and both settings, only 1 of 40 combinations beat the person working solo.

**Why it fails, by the numbers.**

- **Clumsy hands.** 15% to 18% of the frontier models' moves failed. In Fruit Skewer, they threaded **zero of 831** pieces of fruit, and put 293 of the 458 pieces they picked up on the human's side of the table.
- **Getting in the way.** The robot blocked the human in 52 to 80 of 80 runs per task, for 19 to 96 seconds each time. Blocking was the single biggest cause of human delay, which averaged 37% to 55% of the time it takes one person to do the whole job.
- **Slow thinking.** With real-time lag, the robot's share of finished steps collapsed to about 2% or less.

**The surprise: lag sometimes *helped*.** For three of the four frontier models, team efficiency went *up* once real-time lag was added. Why? A robot that acts less also blocks less. The paper puts it neatly: "Latency changes how the agents fail rather than whether they fail."

**The other surprise: the "useless" robot models looked best.** π0.5 scored closest to zero, but it completed **no** steps at all. It scored well mostly by not interfering. A robot that does nothing costs you only a little; a robot that tries and fumbles costs you a lot.

**Talking helps, until it doesn't.** Without lag, letting the pair communicate improved every frontier model. Claude Opus 5.5 went from -4.27 to -1.86, and the share of delay caused by blocking fell from 35% to 15%. But with real-time lag, the robot ignored 13% to 41% of the human's requests, because by the time it had read "please move," the moment had passed.

**Safety.** The robot and human made physical contact in 14% to 50% of runs, depending on the task.

**Real world.** The authors rebuilt all five tasks with the same robot (a two-armed I2RT YAM) and five real people. Frontier models scored between -2.69 and -2.05 and completed at most 5.1% of steps. **But when a team member steered the same robot by remote control (teleoperation), the team scored +0.69**, the robot did 27.6% of the steps, and the person's workload dropped to 0.78. So the hardware is capable. The AI driving it is the bottleneck.

**Why it is convincing.** Strong labs, real hardware, both simulation and real-world trials pointing the same way, and a remote-control comparison that rules out "the robot body is just bad."

## Limitations

- **Small real-world study.** Only five participants, all from the research team, three trials per condition.
- **The human is mostly simulated.** The simulated person is a reasonable stand-in but not a real cook. It finished tasks 3% to 18% later than a perfectly scripted one.
- **Public APIs add delay.** The frontier models ran through internet services, so some of the lag is network and server time, not the model itself. A model running on the robot might be faster.
- **Medium effort only.** Models ran at medium reasoning settings with no cooking-specific training or examples. A system built and tuned for this job could do better.
- **Very low-level control.** Giving models only "move hand to exact coordinates" is fair, but harsh. Real products often add ready-made skills. The authors argue that would hide the real difficulty.
- **No automatic "step back."** The robot was not given a rule to pull its arm out of the shared space when idle. The authors say deciding *when* to get out of the way is part of collaboration, which is fair, but it also makes blocking numbers higher than a simple safety rule might.
- **Kitchen only.** Five tabletop food tasks. Whether this holds in warehouses or hospitals is untested.

## Where this is today

### How it IS used

The paper is about five days old, so no product is built on it yet. The code is public on GitHub under an MIT license, and the authors link a public leaderboard. Its conclusion, that remote human control is the practical option for now, matches what companies are actually shipping.

- **1X NEO** is a humanoid home robot priced from $20,000 (or about $500 a month), with first US deliveries planned by the end of 2026. For chores it cannot do on its own, a remote 1X expert can take control at scheduled times. That is exactly the "teleoperation first" approach COOK-E supports, along with the privacy unease of a stranger seeing into your home.
- **Miso Robotics' Flippy** fries food in restaurants like White Castle. It works at its own fry station, and the latest version cut staff interactions with the machine by 90%. It succeeds by doing one narrow job *separately* from people, not by sharing a counter.
- **Factory cobots** ("collaborative robots") do share space with workers, under the 2025 revision of the ISO 10218 safety standard. It now treats any setup where a person and robot share space as a "collaborative application," and defines a low-risk class of robots limited to 10 kg payload, 50 newtons of force and 250 mm per second. That kind of collaboration works because the task is fixed and the robot is slow and gentle.
- **π0.5**, one of the robot models tested here, is openly available through Physical Intelligence's openpi project. It can tidy kitchens and bedrooms it has never seen, working alone.

### How it ISN'T used

- **No general-purpose AI kitchen partner exists in products.** Nothing on the market lets a frontier language model control an arm side by side with you in an unscripted kitchen, and this paper explains why.
- **"Pause the world while the AI thinks" testing is on its way out.** COOK-E is part of a push toward measuring robots in real time, where lag counts against them.
- **Measuring "did the robot finish its task?" is being replaced** by measuring whether the *person* was helped. That shift is the paper's main legacy if it catches on.

### Lineage

Robots fenced off in factory cells -> slow, force-limited cobots sharing fixed tasks -> language models and vision-language-action models driving robot arms (RT-2, π0.5) -> COOK-E testing them as true teammates -> what you can use today: remote-assisted home robots like NEO and single-station robots like Flippy.

## Why it matters for Brendan

**Unstall.** Your voice chief of staff is not a robot arm, but it is a partner working alongside a busy person, and this paper's measures transfer directly. The key question is not "did the AI do its tasks?" but "did the agent's day get *easier*?", which is the paper's human burden score. Two lessons carry over. First, a helper that does something wrong costs more than one that does nothing, so Unstall should prefer staying quiet when unsure over acting and making the agent clean up. Second, timing is part of correctness. A reminder about a showing that arrives after the agent has already left the office is the voice version of reaching for the marshmallow too late. Ask both questions when you test it.

**CoMinds.** The paper's scoring trick is something you could borrow for hackathon teams. It scores a team on a scale where one person alone is 0 and a well-matched pair is 1, which makes it obvious when adding a teammate *hurts*. Measuring your matched teams against the same baseline (did this team beat what its strongest member would have done solo?) would give you an honest test of whether your matching works.

## Key terms

- **Benchmark**: a fixed set of tests that lets different systems be compared fairly.
- **Latency**: the delay between asking a model for a decision and receiving it.
- **Vision-language-action model**: an AI model that takes in camera images and an instruction and outputs robot movements directly.
- **Teleoperation**: a person controlling a robot remotely, in real time.
- **Human burden**: how much active work the person does compared with doing the whole job alone.
- **Adaptive human simulator**: a virtual person driven by an AI model who reacts to the robot, used in place of real participants.

## If you only have 10 more minutes

Read **Section 3.1 (Task design)** for the five tasks, which are easy to picture, then **Section 4.3 (Sources of failure)**, which explains in plain numbers why the robot hurts more than it helps. Glance at **Section 4.7 (Real world)** for the teleoperation result. Skip Appendices B and C (simulator and control details) and the metric formulas unless you plan to build something like this.

## One question to think about

A robot that did nothing scored better than robots that tried hard and fumbled. In your own products, when should an AI helper choose to do nothing, and how would it know?

## Sources

- [COOK-E paper (arXiv abstract page)](https://arxiv.org/abs/2612.27404)
- [COOK-E paper (full text, HTML)](https://arxiv.org/html/2612.27404)
- [Hugging Face paper page](https://huggingface.co/papers/2612.27404)
- [COOK-E code on GitHub](https://github.com/worv-ai/COOK-E)
- [Trendoday: Hugging Face Daily Papers for December 18, 2026](https://trendoday.com/hugging-face/papers/2026/12/18)
- [Blockchain.news: COOK-E benchmark summary](https://blockchain.news/news/cook-e-human-robot-collaboration-benchmark)
- [AI Weekly: COOK-E summary](https://aiweekly.co/alerts/cook-e-frontier-ai-agents-slow-human-robot-kitchen-teams)
- [Notebookcheck: 1X NEO launch and remote experts](https://www.notebookcheck.net/1X-NEO-household-robot-set-to-launch-by-the-end-of-2026-but-with-a-controversial-catch.1295772.0.html)
- [Fortune: Flippy and robot fry cooks](https://fortune.com/2026/02/26/robot-disruption-fast-food-short-order-cook-flippy-labor-shortage/)
- [The Robot Report: ISO 10218 changes for cobots](https://www.therobotreport.com/evolving-robot-standards-mean-cobots-implementations/)
- [Physical Intelligence: π0.5](https://pi.website/blog/pi05)
- [openpi on GitHub (π0.5 checkpoints)](https://github.com/Physical-Intelligence/openpi)
