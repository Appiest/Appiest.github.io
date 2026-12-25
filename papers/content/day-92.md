---
day: 92
title: "Do as SIMON Says: Agentic Self-Improving Motion Synthesis for Humanoid Robots"
short_title: "SIMON (an AI coder that teaches a humanoid robot to move by writing and fixing programs)"
authors: "Runpei Dong, Xialin He, Saurabh Gupta, C. Karen Liu (UIUC, Amazon FAR, Stanford)"
year: 2026
link: "https://arxiv.org/abs/2612.35514"
track: "Frontier"
section: "Frontier"
tldr: "SIMON lets an AI coding agent teach a humanoid robot new whole-body tasks by writing motion as editable Python programs, testing them on a physics-based controller, reading what went wrong and saving what worked as reusable skills, with no neural network retraining, reaching 98.4% success on 1,856 simulated scenes and 53 of 60 trials on a real Unitree G1."
---

# Day 92: Do as SIMON Says: Agentic Self-Improving Motion Synthesis for Humanoid Robots

Runpei Dong, Xialin He, Saurabh Gupta and C. Karen Liu, with affiliations listed as UIUC, Amazon FAR (Amazon's Frontier AI and Robotics lab) and Stanford. Posted to arXiv on December 21, 2026, and the #2 paper of the day on Hugging Face on December 23, right behind Day 91's MiniSkydive. It is a preprint, so it has not been peer reviewed. [Read the paper](https://arxiv.org/abs/2612.35514). Track: Frontier.

**How I read it.** I couldn't open arXiv directly from my workspace today, so I read the paper's content through alphaXiv and HyperAI (which mirror the paper's sections, figures and results), and cross-checked numbers against two independent write-ups (AI Weekly and Teahose). Where those sources disagreed or were vague, I say so. The analogies, the walkthrough and anything marked "my illustration" are mine.

## TL;DR

Instead of training a robot's brain on thousands of demonstrations, let an AI coder write the robot's movements as a program, run it on a reliable "muscle" controller, read the error report, fix the code, and keep a growing notebook of lessons and a library of proven moves.

## What it builds on

- **Backpropagation (Day 2)** and **DQN (Day 6)**: the usual way to teach robots is to train neural network weights, by imitation or by trial-and-error reinforcement learning. SIMON is notable because it changes *no* weights at all.
- **GPT-3 (Day 11)** and **InstructGPT (Day 16)**: the coding agent is a large language model that can follow instructions and write code.
- **ReAct (Day 18)**: the "think, act, look at the result, repeat" loop. SIMON's loop is ReAct for robot motion, where "look at the result" means reading a physics report.
- **RT-2 (Day 21)**: the "train one big vision-language-action model" approach. SIMON is a deliberate alternative: code first, and only later distill into a neural planner.
- On this site's frontier days: **AW-0 (Day 31)** had a robot write its plan as code; **World In-Context Learning (Day 49)** had a robot learn by practicing and writing notes instead of retraining; **ForceHarness (Day 60)** and **Freehand (Day 70)** were about how the "harness" around a frozen model matters as much as the model. SIMON pushes all three ideas into full-body humanoid motion.

## The world before this paper

Humanoid robots got much better at *following* a motion in 2025 and 2026. Controllers like NVIDIA's SONIC can take a target motion (say, a recording of a person squatting and reaching) and make a real robot copy it while staying balanced. But that only moves the problem: someone still has to supply the target motion for every new task, usually by **teleoperation** (a person wearing VR gear puppeteers the robot), **motion capture** (recording a human in a suit with markers) or task-specific video. That is slow and expensive, and it doesn't scale to "duck under this particular desk, then pick up that box." The other big route, training a giant vision-language-action model like RT-2 or Figure's Helix, needs hundreds of hours of demonstrations. The question this paper asks: can an AI agent *invent* the motions itself, starting from nothing, the way a programmer writes and debugs software?

## Core ideas

### 1. Motion as code (editable motion programs)

**What it is.** The robot's movement for a task is written as a short Python program. Running the program produces a **reference trajectory**: a timeline of where the robot's body should be, 50 times per second (50 Hz). Each tick specifies the position of the robot's **base** (its pelvis, roughly where it is standing and which way it faces) plus the angles of 29 body joints, and 14 more hand joints when it has dexterous hands. **Degrees of freedom** is the robotics term for how many separate things can move; this is a robot with dozens.

**How it works, step by step.** Every program has three parts:

1. **Tools**: reusable building blocks the agent writes for itself, such as **inverse kinematics** (math that answers "what joint angles put my hand at that exact spot?"), footstep planning, path bending and small trajectory optimizers.
2. **A phase composer**: the part that strings actions in order, like "walk to the table, squat, reach, grasp, stand, carry."
3. **Scene parameters**: the numbers that adapt the motion to this specific room, like how far from the box to stand or how deep to squat for this desk height.

Because the parameters are separate, one program can work across many layouts: a different desk height just changes a number.

**Analogy.** A choreographer writing a dance in notation rather than a dancer learning purely by feel. The notation can be read, edited and reused: "in this version, bend lower on count 3." A neural network's learned motion, by contrast, is a blob of millions of numbers you can't edit by hand.

**A mental picture.** "Walk under the desk to the far side." The program says: walk to 0.5 meters before the desk, lower the pelvis by an amount computed from the desk's height, shuffle forward in short steps, rise once clear. Change the desk, and the same program recomputes the squat.

### 2. A reliable body plus a detailed error report (frozen tracker as executor and verifier)

**What it is.** SIMON doesn't control the robot's motors directly. It hands its reference trajectory to **HERO-S**, a pretrained **tracker**: a neural controller whose only job is to make the real (or simulated) body follow a target motion without falling. HERO-S comes from the same group's earlier HERO work. It is **frozen**, meaning it is never retrained during SIMON's learning. It is also **odometry-aware**, meaning it keeps track of where the robot actually is in the room (odometry is estimating your own movement, like counting steps), and it adds small corrections to the base and hands so drift doesn't add up.

**How it works, step by step.**

1. The program produces the 50 Hz reference.
2. HERO-S executes it under physics: real gravity, friction and contact, in simulation or on hardware.
3. A **verifier** checks the result. There is a simple pass or fail test (did it reach the goal, stay upright and balanced, avoid touching things with anything but its feet when it shouldn't?).
4. Crucially, it also returns **diagnostics**: how far the actual motion deviated from the intended one, and at which moments, plus **contact forces** (how hard each part of the body pushed against things). That's what tells the agent *why* it failed, not just *that* it failed.

**Analogy.** A screenwriter and a skilled stunt performer. The writer describes the scene; the performer does it safely; afterwards the performer says, "I couldn't hit that mark because the jump was 20 centimeters too far, and my left foot slipped at second three." That kind of note is what lets the writer fix the script.

**Why the tracker matters so much.** In the paper's ablation (testing with a piece removed), swapping HERO-S for SONIC, a strong tracker that keeps track of the body locally rather than where it is in the room, dropped success from 98.4% to 56.6%. The "muscles" have to be trustworthy and globally aware for the coding approach to work.

### 3. A debugging loop that runs like science (iterative closed-loop development)

**What it is.** The agent improves its programs over many rounds, using a disciplined loop the paper spells out.

**How it works, step by step.** Each iteration:

1. Look at the diagnostics from scenes that failed.
2. **Cluster** the failures by cause (for example, "all the stair scenes where the toe clipped the step").
3. Pick a cluster that has a fix not yet tried.
4. Write a **falsifiable hypothesis**: a guess that a test could prove wrong, like "lifting the swing foot 3 cm higher will clear the stair edge."
5. Revise the program, run quick offline checks, then test on a batch of scenes.
6. Keep the new program only for scenes where it beats the previous best (the paper calls the best-so-far programs the **frontier**), and log what happened either way.

Many sessions can run in parallel; with eight sessions, the system reached 95% completion twice as fast.

**Analogy.** A good film crew doing pickups. You don't reshoot everything. You list what went wrong, group the problems ("all the night exteriors are underexposed"), try one specific fix, check the dailies, and keep the takes that are actually better.

### 4. A notebook of lessons and a library of moves (experience E and skill library S)

**What it is.** Nothing SIMON learns goes into neural network weights. It goes into text and code, in two layers:

- **Local memory**: per-scene logs of hypotheses and outcomes, plus that frontier of best programs.
- **Transferable memory** that carries across tasks and sessions:
  - **Experience (E)**: evidence-backed lessons and known limits of the tracker, in plain text. My illustration of the kind of entry this means: "HERO-S can't squat below hip height while walking; split into stop, squat, shuffle."
  - **Skill library (S)**: solved, parameterized procedures, each tagged with when it applies and the trials that support it, like "carry a box up to 10 kg" or "pass through a doorway."

**Why it matters in numbers.** Starting a new batch with E and S already filled in raised first-attempt success from 34.7% to 77.3%. Removing E and S entirely dropped overall completion to 67.2%. When learning on the real robot, each trial got faster as the notebook grew, from 17.4 minutes to 4.9 minutes.

**Analogy.** A cookbook plus a kitchen journal. The journal says "this oven runs hot, drop 15 degrees." The cookbook holds recipes that have been proven to work. A new cook with both is far better on day one.

### 5. Compiling the agent away (SIMON-Gen and distillation)

**What it is.** Running a large AI model for every robot motion is slow and costs money. So once enough skills are verified, SIMON compiles them into **SIMON-Gen**, a generator that makes motions from the skill library with *no* language model calls. SIMON-Gen produced about 600,000 example episodes, which were used to train a **vision-language planner** (a 16-layer neural network, specifically a "flow-matching diffusion transformer," a cousin of the image generators from Day 12) that runs on the real robot from its head camera.

**Analogy.** A screenwriter's room drafts and tests a show's formula, then hands a "series bible" to the production team, who can turn out episodes without the writers in the room.

This is the most interesting twist in the paper: code isn't instead of neural networks forever. Code is how you *make the training data* for a neural network without a human demonstrating anything.

## Walkthrough: one task, from empty notebook to robot

My illustration, stitched together from how the paper describes the system. The task: "Pick up the box by the wall and put it on the table."

1. **First attempt.** The empty agent writes a program: walk to the box, bend at the waist, reach with both arms, stand, walk to the table. HERO-S runs it in simulation.
2. **Failure report.** The robot tips forward when bending. Diagnostics show the pelvis was far behind the planned position and front contact forces spiked.
3. **Hypothesis.** "Bending at the waist moves the center of mass too far forward. Squatting with knees instead, and standing 10 cm closer, will keep balance."
4. **Revise and test.** The new program squats. Success on 70% of box scenes. The ones that fail all have heavy boxes.
5. **Next cluster.** "For heavy boxes, lean back slightly while standing up." Success rises.
6. **Write it down.** A lesson goes into E ("this tracker tips if the pelvis lags during forward reaches"). The working program goes into S as "pick up box," with parameters for box size and distance.
7. **Next task.** "Carry the box up the stairs" starts by reusing "pick up box" from S.
8. **Later.** SIMON-Gen turns hundreds of these skills into many thousands of example episodes, a planner learns from them, and the real robot runs that planner from its head camera.

## What they showed

**Simulation: 1,856 scenes.** These covered walking to goals, stairs, doorways, ducking under a desk, grasp-and-place, and carrying boxes. In one session SIMON solved 98.4% (plus or minus 1.6%), and across eight sessions 100%. A run cost about $278 in AI usage, according to one summary. The comparison method, ASPIRE (a pretrained walking controller plus arm inverse kinematics), got 76.5%. Note the setups aren't identical: ASPIRE uses a learned walking policy, and SIMON leans on the pretrained HERO-S tracker.

**SIMON-Gen, with no AI in the loop:** 91.6% success with one try, 97.1% with five and 97.6% with ten.

**Public benchmarks with zero demonstrations.**

| Benchmark | SIMON | Best comparison |
| --- | --- | --- |
| SIMPLE (90 loco-manipulation layouts) | 89/90 agent-free, 90/90 online | 87/90 (ATLAS); 84/90 for the best policy trained on 100 demos |
| HumanoidDojo (40 harder tasks) | 48.3% | 30.8% for the best policy trained on 50 demos |

**Real robot (Unitree G1).** The G1 is a child-sized humanoid (about 127 cm) that Unitree launched at a $16,000 list price, and it's now a common research robot.

- The distilled planner succeeded in **53 of 60** real navigation and box-carrying trials (88%).
- More striking: learning *directly* on hardware, using only the head depth camera, with no simulator, no demonstrations and no weight updates, SIMON reached **36 of 60** full-task successes (60%) on six two-stage tasks like opening a fridge to fetch a drink, restocking snacks and inserting a book on a shelf. On five tasks it had never seen and with no task-specific hints, it reached 54%.

**Bonus: retargeting.** **Retargeting** means converting a human's recorded motion to a robot's different body. Using SIMON's revise-and-check loop improved retargeting by 2.1 to 4.8 percentage points.

**Why it's convincing.** It beats methods trained on 50 to 100 demonstrations while using none, it works on real hardware, and the ablations show each piece (the tracker, the memory) carries real weight. The headline result is not just a number; it's a new workflow for producing robot data.

## Limitations

What the authors say:

- **The tracker sets the ceiling.** HERO-S can't do agile, parkour-style moves, so SIMON can't either. The agent can only write motions its "muscles" can perform.
- **Vision limits on the real robot.** The head camera struggles with narrow gaps and small, close-up grasps.
- **It's slow online.** Each real-world trial involved minutes of AI deliberation (17.4 minutes early on, 4.9 later).
- **Code is a choice, not a proof.** The authors note they chose Python as the representation; they don't claim code is the best or final way to represent robot behavior.

What the summaries and I would add:

- **Simulation has "cheat codes."** The simulated runs give the agent exact scene geometry and detailed rollout diagnostics, which a real robot in a messy home doesn't get. That's a big part of why simulated success is so high.
- **HumanoidDojo needed a lot.** Those results used 48 hours of exploration and access to the robot's global position; removing global position dropped performance sharply (to about 19% for a 24-hour run).
- **Real-world precision is uneven.** The second stage of tasks (actually grabbing the fridge item, inserting the book) is the weak point; fridge fetch and book insertion were each 4 out of 10.
- **Which AI wrote the code.** One summary says the coding agent was a Claude model; I couldn't confirm the exact model from the pages I could read. Either way, results likely depend on having a strong coding model.
- **Safety.** Letting an AI write and run motion code on a physical robot is powerful, and the earlier Code as Policies work (2022) explicitly warned that generated programs can cause unintended physical behavior. The real-world learning here ran in controlled lab settings.

## Where this is today

### How it IS used

- **The tracker layer is real and shipping in open source.** NVIDIA's **GEAR-SONIC** is an open whole-body controller for the Unitree G1 (code under Apache 2.0, weights under NVIDIA's open model license) that can be driven by VR teleoperation, a joystick, or a vision-language-action model given a text command like "pick up the cup." That's the same "smart muscles that follow a target" layer SIMON sits on top of, and SIMON's ablation used SONIC as a comparison.
- **Amazon FAR is actively building robot AI.** Earlier this month (December 2026) Amazon's FAR group announced **FAR-1**, a 62-billion-parameter multimodal model for robot perception that it says already runs on about 500 robots, with plans to scale deployments tenfold in 2027. FAR-1 is a perception model, not SIMON, but it shows that the lab behind this paper is putting robot AI into production.
- **"Code as policy" is an established research line.** Google's **Code as Policies** (2022) first showed a language model writing robot control code from instructions, and **Voyager** (2023) had an agent build up a growing skill library of code in Minecraft. SIMON is a direct descendant of both, scaled up to full-body humanoid motion with a physics verifier.
- **SIMON itself** is days old. One aggregator page links a code repository under Amazon FAR's name, but I couldn't confirm it's public, so treat adoption as unknown.

### How it ISN'T used

- **Commercial humanoids mostly run end-to-end neural models, not code.** Figure's **Helix**, for example, is a single vision-language-action model trained on about 500 hours of teleoperated demonstrations, with a slow "System 2" brain (7 billion parameters) and a fast "System 1" motor network (200 times per second) controlling the whole upper body. That's the RT-2 lineage (Day 21), and it's still the dominant industry bet.
- **Teleoperation is still how most robot data gets made.** Products and labs still lean heavily on humans in VR rigs to demonstrate tasks; SIMON is a proposal to replace much of that with agent-written motions, but it hasn't displaced it.
- **The likely future is both.** SIMON's own SIMON-Gen step suggests the realistic path: use code-writing agents to generate verified training data, then train neural policies on it. So "code instead of networks" is less likely to win than "code to make data for networks."

### Lineage

Hand-programmed robot routines -> Code as Policies (2022, language models write robot code) and Voyager (2023, growing code skill libraries) -> motion trackers that follow any target (SONIC, HERO) -> SIMON: an agent that writes, tests and remembers whole-body motion programs, then compiles them into training data for a neural planner.

## Why it matters for Brendan

- **Standard Physics.** Your app scans a space and checks it for accessibility. SIMON's verifier is essentially "can a body physically get through this space?": doorways, under-desk clearance, stairs, reaching for objects. The pattern of a scanned scene plus parameterized motion programs plus a physics check is a direct path to *simulated walkthroughs* of a scan: not just "this door is 30 inches wide" but "a wheelchair user's turning path fails here." The same "separate the reusable procedure from the scene parameters" idea would let one check adapt to every room you scan.
- **Your memory startups (and Amelia).** SIMON's two-layer memory is a clean model for any agent that should get better over time without retraining: local logs plus a best-so-far frontier, and a transferable layer of *evidence-backed* lessons and proven procedures, each tagged with when it applies. The "evidence-backed" part is the transferable lesson: store what was verified, with the trials that support it, not just what the agent guessed. Day 47's Memory Trap showed what goes wrong when memories aren't checked.

## Key terms

- **Humanoid whole-body control**: coordinating a robot's moving base and all its joints at once, like ducking under a table while carrying a box.
- **Reference trajectory**: a timeline of target body positions (here, 50 per second) that a controller tries to follow.
- **Tracker**: a pretrained controller that makes a robot follow a target motion without falling; here HERO-S, kept frozen.
- **Verifier diagnostics**: the detailed error report after a run, such as how far the body drifted from the plan and contact forces, not just pass or fail.
- **Skill library**: a collection of proven, reusable programs, each tagged with when it applies.
- **Distillation**: training a fast neural network on examples produced by a slower system, so you get the slow system's behavior at the fast system's speed.

## If you only have 10 more minutes

Look at the **overview figure** (instruction and scene, to motion program, to HERO-S, to diagnostics, back to the agent), then read **the method sections on "Motion Programs and Self-Created Tools" and "Iterative Closed-Loop Development"**, which are the paper's most transferable ideas. Then glance at **the online learning curves and ablation figure** to see how much the tracker and the memory each matter. Skip the retargeting section and the planner architecture details unless you're building robots.

## One question to think about

SIMON can only write motions its "muscles" (the tracker) can perform, so the agent's creativity is capped by the body underneath. In your own products, what's the equivalent fixed layer that limits what an AI agent can do, and is it worth improving that layer before making the agent smarter?

## Sources

- [SIMON paper (arXiv abstract page)](https://arxiv.org/abs/2612.35514)
- [SIMON paper on alphaXiv](https://www.alphaxiv.org/abs/2612.35514)
- [SIMON paper on HyperAI](https://hyper.ai/en/papers/2612.35514)
- [AI Weekly: SIMON writes humanoid motion as code](https://aiweekly.co/alerts/simon-writes-humanoid-motion-as-code-5360-on-real-robot)
- [Teahose summary of SIMON](https://www.teahose.com/paper/arXiv%20Physical%20AI/Do%20as%20SIMON%20Says_%20Agentic%20Self-Improving%20Motion%20Synthesis%20for%20Humanoid%20Robots)
- [Hugging Face daily papers ranking, December 23, 2026 (Trendoday)](https://trendoday.com/hugging-face/papers/2026/12/23)
- [HERO project page](https://hero-humanoid.github.io)
- [NVIDIA GEAR-SONIC model page](https://huggingface.co/nvidia/GEAR-SONIC)
- [The AI Insider: Amazon introduces FAR-1](https://theaiinsider.tech/2026/12/05/amazon-introduces-far-1-robotics-ai-model-already-running-on-500-robots/)
- [Google Research: Robots that write their own code (Code as Policies)](https://research.google/blog/robots-that-write-their-own-code/)
- [Voyager: An Open-Ended Embodied Agent](https://arxiv.org/abs/2305.16291)
- [Figure: Helix, a vision-language-action model](https://figure.ai/news/helix)
- [The Robot Report: Unitree unveils G1 humanoid for $16K](https://www.therobotreport.com/unitree-robotics-unveils-g1-humanoid-for-16k/)
