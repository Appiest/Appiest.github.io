---
day: 96
title: "Memory as Program: Should Agents Run Their Experience Instead of Rereading It?"
short_title: "Memory as Program (an agent that turns its past mistakes into rules it must obey, not notes it might read)"
authors: "Tianyi Tang, Yuyang Li, Jie-Jing Shao, Haiyan Yin (A*STAR, Singapore; National University of Singapore)"
year: 2026
link: "https://arxiv.org/abs/2612.38570"
track: "Frontier"
section: "Frontier"
tldr: "Instead of pasting an AI agent's past experience into its prompt and hoping it takes the hint, MemAP turns that experience into small programs that block actions which failed before and score the rest by how well similar actions worked, which more than doubles the success of note-style memory on a hard web-browsing benchmark while using fewer tokens per solved task."
---

# Day 96: Memory as Program: Should Agents Run Their Experience Instead of Rereading It?

Tianyi Tang and Yuyang Li (equal contribution), Jie-Jing Shao and Haiyan Yin, at the Centre for Frontier AI Research (CFAR) and IAIC, A*STAR, Singapore, with Yuyang Li also at the National University of Singapore. Posted to arXiv on December 23, 2026. The author who submitted it to Hugging Face says it has been accepted at ICLR 2027; I could not confirm that independently. [Read the paper](https://arxiv.org/abs/2612.38570). Track: Frontier.

**How I read it.** I read the full arXiv HTML version, including the main appendix sections (cost, poisoning study, case study), plus the Hugging Face paper page and comments and two write-ups (AI Weekly and a Medium explainer). The analogies, the walkthrough and anything marked "my illustration" are mine.

## TL;DR

Memory that an AI only *reads* is advice it can ignore; memory that an AI *runs* as code becomes a rule it has to follow, and on web tasks that switch turned a 23% agent into a 58% one using the exact same experience.

## What it builds on

- **DQN (Day 6)**: the idea of an **action value** (a number estimating how good an action is, learned from rewards) and the balance between **exploiting** what worked and **exploring** what has not been tried. MemAP brings both back, without any neural network training.
- **ReAct (Day 18)**: the agent underneath is a ReAct-style agent that reasons, then clicks or types on a web page.
- **RAG (Day 14)**: retrieval is half the system. The difference is what happens after retrieval: RAG pastes what it finds into the prompt; MemAP feeds it into code.
- **GPT-3 (Day 11)** and **InstructGPT (Day 16)**: GPT-4o and GPT-5 propose the candidate actions and do the bookkeeping.
- On this site's frontier days: **MemoryTax (Day 28)** asked whether agent memory is worth its cost; this paper reports the lowest tokens per solved task of anything it compared. **The Memory Trap (Day 47)** showed a harmless note can be overgeneralized into skipping safety checks; MemAP's rules only fire in a precisely matching situation, which is one answer to that problem. **Leto (Day 62)** judged memories by whether they help later; MemAP literally scores past actions by their outcomes. **MAPE (Day 51)** let an AI invent memory systems as code. **Freehand (Day 70)** argued the best harness makes the fewest decisions in code; today's paper argues the opposite for one specific job.

## The world before this paper

By late 2026, almost every AI memory system works the same way at the last step. Whether it stores facts (Mem0), linked notes (A-MEM), reusable workflows (Agent Workflow Memory) or skills, it eventually **pastes text into the prompt** and lets the model decide what to do with it. The authors call this memory as **context**. It works for facts like "the user is vegetarian." It works badly for lessons like "last time you clicked Export on this report page before choosing a date range, the task failed." The model reads that, and then, quite often, does the same thing again, especially when its own instinct points the other way. The note is advice, not a rule. Meanwhile, decades of older AI research (classical planners that check preconditions, "shields" that block unsafe actions in robots, "episodic control" that values actions by remembered outcomes) knew how to make experience binding. Nobody had cleanly combined those tools into the memory of a modern LLM agent, built from the agent's own experience with no hand-written rules and no training.

## Core ideas

### 1. Memory as control, not context

**What it is.** The paper's central claim is a change of role. In a normal system, memory is something the model **reads**. In MemAP (Memory as Program), memory is the **settings of a small fixed program** that sits between the model and the world. The model still proposes what to do. The program decides which proposals are allowed and which one wins.

**How it works, step by step.**

1. Every step the agent takes is saved as a **record** with four parts: the situation it was in (the **decision context**), the action it took, how well it turned out (the **return**, a score from success to failure), and an **admissibility label** (a yes or no tag meaning "this action is allowed here" or "this action is known to be wrong here").
2. At each new step, the language model proposes five candidate actions in one call.
3. A set of fixed functions (the paper calls them programs) look up relevant records, delete any forbidden candidates, score the survivors, and pick one.
4. The language model never has to "remember to remember." The past acts on the decision directly.

**Analogy.** Think of a film production after a bad shoot day. The context approach is writing "remember, the generator at Location B fails in the heat" in the crew newsletter. The program approach is putting a rule in the scheduling software: you literally cannot book Location B after noon in July without a backup generator. Same lesson, but one is advice and one is enforced.

**Why it matters.** The cleanest experiment in the paper (Core idea 4 and "What they showed") gives the model the exact same experience both ways. Read as text: 22.7% success. Run as code: 57.9%.

### 2. A "programmable" view of experience: turning web pages into typed structures

**What it is.** Code can't reason about vague prose, so MemAP first translates each situation into a structured form the programs can compare. This is the **programmable symbolic interface**.

**How it works.**

1. A **parser** (an LLM call that converts text into structured data) turns the current page and task into **entities** with **types** and **predicates** (conditions). For example, the task "top-selling brand in Q1 2022" becomes: an entity of type *product*, with a predicate on *time* using *equals*.
2. A target button is described by what it is and where it sits (its accessible name, like "Show Report," its role, its parent group and neighbors), not by the page's internal ID number. That is what lets a lesson from one page apply to a similar page.
3. MemAP keeps a **transferability graph**: a table of weights saying how well experience with one kind of situation carries over to another. In the paper's case study, experience with *orders filtered by a date range* transfers to *products filtered by an exact date* with a weight of 1.0 (fully), while some other pairs score near 0.07 (barely).
4. These weights start at fixed defaults and are adjusted from feedback over time.

**Analogy.** A good assistant director doesn't remember "on Tuesday, Sam broke the light in Room 3." They remember "tall stands, narrow doorways, inexperienced grips: watch out." They've abstracted the situation into types, so it applies to new rooms and new crews. The transferability graph is a running estimate of which abstractions actually carry over.

**Mental picture.** Two pages: a "Bestsellers report" and an "Orders report." Both have a Period dropdown, From and To date boxes and a Show Report button. As raw HTML they look different. As typed structures they look nearly identical, so a lesson learned on one applies to the other.

### 3. Four small programs: retrieve, block, score, explore

This is the heart of the system. Every step runs the same four functions in order.

**a. Retrieval program.** Find past records whose situation is transferable enough to the current one: their transferability score must clear a threshold (a minimum cutoff the system learns). Irrelevant memories never enter.

**b. Constraint program (the gate).** For each candidate action, check whether any record says that exact action is **inadmissible** in an **identical** symbolic situation. If so, the candidate is deleted. If every candidate gets deleted, the model is asked for fresh proposals. Importantly, the gate is narrow: a failure on one kind of page does not ban the action everywhere. (A blunt version that blocks every previously failed action on the same page reached only 18.2%, versus 57.9% for the full system.)

**c. Value program.** For each surviving candidate, average the returns of similar past actions, weighted by how transferable each memory is. This gives a score: "actions like this, in situations like this, usually worked about this well."

**d. Novelty program and the choice.** If the best value clears a second threshold (enough evidence to trust it), pick that action: **exploit**. If no candidate has enough evidence, pick the one *least* covered by past experience: **explore**. Untried options get a chance instead of the agent dithering.

**Worked example (from the paper's case study).** Task: "What is the top-1 best-selling brand in Quarter 1 2022?" The agent is on the Bestsellers report settings page. The model proposes five actions, and the value program scores them:

| Candidate | Value score |
| --- | --- |
| Choose "Year" in the Period dropdown | 0.571 |
| Click the "Order Qty" column header | 0.485 |
| Click "Export" | 0.385 |
| Click "Show Report" | 0.381 |
| Click the "From" date box | 0.379 |

The top score clears the threshold, so MemAP exploits and sets the period first. Past experience has taught it that configuring the report before pressing Show Report or Export is what works.

**Analogy.** A seasoned casting director with a mental rolodex. Retrieval: "who have I seen in roles like this?" Gate: "never cast someone who walked off a set like this one." Value: "how did people like this do in parts like this?" Explore: "when I have no track record to go on, see someone new."

### 4. Learning how to use experience, while the code stays fixed

**What it is.** After each task, a **reflection agent** (another LLM call that reviews what happened) updates the **program state**: the records, their returns and labels, the transferability weights and the two thresholds. The four functions themselves never change. What changes is the settings they run on.

**How it works.**

1. The reflection agent looks at the whole trajectory and the outcome.
2. It assigns or revises returns and admissibility labels for the steps.
3. It adjusts the transferability weights it used and tunes the thresholds (how similar is "similar enough," how much evidence is "enough").
4. It also reviews every action the gate blocked, alongside the record that blocked it, and fixes records that contradict what was actually observed. So a rule is binding in the moment but can be overturned later.

**Why this matters.** Hard gates are dangerous if a memory is wrong: a bad record can block the right action forever. The authors tested this directly by poisoning the memory, flipping the labels on the correct action at 86 critical decisions so the agent believed the right move was forbidden. Success crashed to 23.3%. With reflection, it recovered to 88.3% within three rounds; without reflection, it stayed at 6.7%. Because every block points to the record that caused it, errors can be traced and fixed.

**Analogy.** A studio's rulebook is printed once, but the specific blacklists, budgets and approval limits inside it are updated after every production wrap meeting.

## Walkthrough: one decision, two ways

My illustration, built from the paper's mechanics.

1. **The situation.** An agent is on a store's admin panel and must cancel an order. Last week, on a similar page, it clicked "Delete" instead of "Cancel," and the task failed.
2. **Memory as context.** The prompt now includes: "Previous attempt: clicking Delete on the order page failed; Cancel was correct." The model reads this, but "Delete" is big and red and looks right, so in some fraction of runs it clicks it anyway. In the paper's repeated-error test, note-style memory still repeated a recorded failure 10.6% of the time overall, and 30.6% of the time when the model's own instinct favored the bad action.
3. **Memory as program.** The model proposes five actions, including "click Delete." The gate finds a record: same symbolic context (order page, cancel task), action Delete, label inadmissible. Delete is removed before the choice is made. Of the remaining candidates, "click Cancel" has the highest value from past returns, so it is chosen. In the same test, MemAP repeated a recorded failure 0.3% of the time overall, and 1.2% when the model's instinct fought it.
4. **After the task.** The reflection agent confirms the record was right, and nudges the transferability weights so this lesson also applies to, say, "cancel a subscription."

## What they showed

**The main benchmark.** WebArena: 812 realistic web tasks across a shopping site, a store admin panel, a Reddit clone, GitLab, a map service, and cross-site tasks. Success is checked automatically by looking at the final state of the website.

| System (GPT-4o unless noted) | Kind | WebArena success |
| --- | --- | --- |
| ReAct baseline | no memory | 12.3% |
| A-MEM | note-style memory | 27.7% |
| ASI | skill library | 29.4% |
| AWM | reusable workflows | 35.5% |
| WebOperator | tree search, no long-term memory | 54.6% |
| NesyProAct | symbolic checks on actions | 58.2% |
| WALT (GPT-5) | multi-agent | 50.1% |
| **MemAP** | memory as program | **61.9%** |
| **MemAP (GPT-5)** | memory as program | **68.7%** |

- The gap to text-based memory is huge: 26 to 34 percentage points over A-MEM, ASI and AWM. The closest rival, NesyProAct, also checks rules on candidate actions, and MemAP beats it in five of six domains (NesyProAct wins on the Reddit clone, 85.8% vs 77.4%). MemAP's biggest leads are on the admin panel and cross-site tasks, where lessons have to carry across pages.
- **Upgrading the model helps.** Swapping GPT-4o for GPT-5 adds 6.8 points, spread across every domain.

**Does retrieval survive a growing memory?** They hid one useful memory among more and more irrelevant ones, from 59 records to 2,325, and measured **Hit@5** (how often the useful memory shows up in the top five results). MemAP lost 14 points; standard embedding search lost 29 and A-MEM lost 35. At the largest size, MemAP found the right memory twice as often as A-MEM.

**Does it transfer to real websites it has never seen?** Memory built only on the benchmark's fake shopping site was used, unchanged, on live Amazon and Target (simple no-login search and filter tasks).

| | Amazon (39 tasks) | Target (36 tasks) |
| --- | --- | --- |
| No memory | 5.1% | 13.9% |
| A-MEM | 15.4% | 11.1% |
| NesyProAct | 12.8% | 13.9% |
| **MemAP** | **25.6%** | **19.4%** |

Notice that A-MEM actually did *worse* than no memory on Target: having old experience isn't automatically helpful. MemAP also finished successful tasks in fewer steps. On 300 open-ended tasks on live websites (Online-Mind2Web), starting from empty memory, MemAP reached 32.3% vs 27.0% for NesyProAct and 16.0% for ASI.

**The ablations: which parts matter?** On WebArena-Lite (a smaller, cleaned-up subset of WebArena):

| Variant | Success |
| --- | --- |
| Full MemAP | 57.9% |
| Swap structured retrieval for ordinary embedding search | 31.8% |
| Remove the gate | 34.5% |
| Remove scoring | 40.9% |
| Freeze the program state (no learning from feedback) | 33.5% |
| Same experience, pasted into the prompt ("memory as context") | 22.7% |
| No memory | 11.5% |

The most convincing test: they handed the model *exactly* the structured information the programs use (which actions are forbidden, what the scores are) and told it to apply them itself. That got 29.1%. Running only the gate as code jumped to 50.3%. Even when explicitly told an action was forbidden, the model still took it in up to 6.3% of the relevant decisions. That's the paper's thesis in one number.

**Cost.** MemAP makes about 12 LLM calls per task (more than a plain ReAct agent's 8, fewer than NesyProAct's 20) and takes about 33 seconds per task. Because it succeeds far more often, it uses the **fewest tokens per solved task** of anything compared: 125,000, versus 218,500 for A-MEM and 472,000 for plain ReAct. Swapping the parser and reflection models for the much cheaper GPT-4o-mini still gave 45.5%.

**Why it's convincing.** The memory-as-context comparison holds everything else fixed: same model, same actions, same experience. Only *how* memory reaches the decision changes, and the result more than doubles.

## Limitations

- **Web only.** Everything is tested on websites, where pages have a clean structure (buttons with names, groups, neighbors) that is easy to parse into types. The authors say extending the symbolic interface to other environments is open. Messy settings like a live conversation or a robot's camera feed are much harder to type cleanly.
- **Wrong rules bite until fixed.** The authors acknowledge that an incorrect record can block a valid action until reflection revises it. The poisoning study shows recovery takes a few rounds, and that without reflection the damage is severe (6.7%).
- **Apples and oranges in the big table.** Only A-MEM and ASI were rerun by the authors under their own setup. Most other baseline numbers are copied from those papers' own reports, with different prompts and settings. The ablations are cleaner evidence than the leaderboard-style table.
- **Not the top of the public leaderboard.** Independent WebArena leaderboards list systems at around 71% to 74% (for example WebTactix and OpAgent), above MemAP's 68.7% with GPT-5. Settings differ, so it's not a direct comparison, but "best among memory methods" is the accurate claim, not "best web agent."
- **Small live-site tests.** The Amazon and Target results are 39 and 36 tasks, absolute success is still low (19% to 26%), and tasks were limited to search and navigation with no logins or purchases.
- **The code isn't fully out.** The submitter's comment on Hugging Face says the GitHub repository currently has only the framework skeleton, so nobody has independently reproduced the numbers yet. A reproducibility tracker (OpenTrain) marks the benchmark evidence as not yet verified.
- **Who writes the labels?** Returns and admissibility labels are assigned by an LLM reflection agent, not by ground truth. That's flexible but means the system is only as good as that judge, and the poisoning study shows what happens when it's wrong.

## Where this is today

### How it IS used

- **Almost all production memory is still "memory as context," the approach this paper argues against.** **Mem0**, which raised $24M in 2025, reports hundreds of millions of API calls and is the exclusive memory provider for AWS's Agent SDK, stores and retrieves memories and hands them to the model. **A-MEM**, the main baseline here, was a NeurIPS 2025 paper and is widely copied in open-source agents.
- **Agent Skills sit in between.** Anthropic's Agent Skills standard, donated to the Linux Foundation's Agentic AI Foundation in October 2026 and adopted by more than 70 platforms including ChatGPT, Cursor, GitHub Copilot and VS Code, is the main way products give agents procedural know-how. The instructions in a skill are text that loads into context (advisory, in this paper's terms), but a skill can bundle scripts that the agent runs as code without reading them, which Anthropic describes as "consistent and repeatable." That is a coarse, human-written version of the same intuition: when something must happen reliably, run it, don't just describe it.
- **The individual ingredients are old and widely used.** Precondition checks (from the 1971 STRIPS planner), "shields" that block unsafe actions in reinforcement learning, case-based reasoning and count-based exploration all appear in robotics and game AI. The authors are explicit that they claim none of these alone; the contribution is combining them as the memory of an LLM agent, built from its own experience with no training.
- **Guardrails in products are the closest commercial cousin.** Many agent platforms let developers add hard rules (block this tool, require approval for that action). Those rules are written by people, not learned from the agent's own failures. I couldn't find a shipping product that learns its gates from experience the way MemAP does.

### How it ISN'T used

- **No mainstream assistant runs its memory as learned gates and scores yet.** This is a December 2026 research result with a skeleton code release. ChatGPT, Claude and Gemini memory features, as far as I can tell from public descriptions, all work by putting retrieved information into the model's context.
- **Pure prompting of lessons is what's being challenged.** "Reflection" systems that write lessons in plain English for the next attempt (a popular 2023 to 2025 pattern) belong to the same "memory as context" family as the paper's own context-only variant, which scored 22.7% here. (Those specific systems weren't all tested in this paper.)
- **The opposite philosophy is also alive.** Some recent work (like Freehand, Day 70) argues that as models improve, harnesses should make fewer decisions in code and trust the model more. MemAP is a strong data point for the other side, at least for repeated, structured tasks like web navigation, and the two views may simply apply to different kinds of work.

### Lineage

Classical planning and safety shields (1970s to 2018) + episodic control and exploration bonuses from reinforcement learning (DQN era, 2015 to 2016) -> LLM agent memory pasted into prompts (Reflexion, A-MEM, Mem0, workflow memory, 2023 to 2026) -> skills that bundle runnable scripts (Agent Skills, 2025 to 2026) -> this paper: the agent's own experience compiled into gates and scores that bind every decision.

## Why it matters for Brendan

- **Arbor.** In a marketplace where AI agents bid and negotiate for people, the most important memories are hard constraints: "never pay more than X," "this seller failed to deliver twice," "don't bid on behalf of this user without approval above $500." Putting those in a prompt means the agent *usually* honors them; this paper measured exactly that kind of gap (the model broke an explicit "forbidden" up to 6.3% of the time). MemAP's design maps neatly onto an auction: a **gate** for things a bidder must never do, a **value score** from similar past deals' outcomes (a reputation signal built from returns), and an **explore** rule for trying new sellers when there's no track record. And because every block points to the record behind it, you get an audit trail, which matters a lot when money moves.
- **Permissioned relationship memory, Unstall and Amelia.** "Permissioned" is a promise you can only keep in code. If a user says "don't bring up my divorce with my clients," a memory-as-context system is hoping the model complies. A memory-as-program system can make that a gate: in matching contexts, actions that would surface that memory simply aren't allowed, and every refusal is traceable to the permission that caused it. For Unstall, recorded failures ("this lender never responds to email, call instead," "this client hates texts after 8 p.m.") are exactly the lessons that should bind future actions rather than sit in notes. One caution from the limitations: you'd want a reflection or review step so a wrong rule doesn't silently block the right action forever.

## Key terms

- **Memory as context**: past experience pasted into the prompt for the model to interpret, so it is advisory.
- **Memory as program**: past experience used as the settings of fixed code that filters and scores the model's proposed actions, so it is binding.
- **Admissibility**: whether an action is allowed in a given situation; MemAP blocks actions labeled inadmissible in an identical situation.
- **Return**: the recorded score of how well an action turned out, used to estimate the value of similar actions later.
- **Transferability graph**: learned weights saying how well experience from one kind of situation applies to another.
- **Exploit vs explore**: take the best-proven option when the evidence is strong; try the least-tried option when it isn't.

## If you only have 10 more minutes

Read **Section 3.3 (Program Execution and Memory-Induced Control)**: about one page that defines the four programs, and the whole idea is there. Then read **Section 4.4 (Ablation Study)**, especially the "Memory as Context" result and the paragraph where the model is handed the same information and told to apply it. If you want a concrete picture, **Appendix F (Case Study)** walks through the Bestsellers report decision with real scores. Skip the related work, the per-domain breakdown in Table 1 and the lists of Amazon and Target tasks.

## One question to think about

The paper shows that when a rule really matters, telling a model the rule is weaker than enforcing it in code. But writing too many rules in code makes a system brittle, which is the case Freehand (Day 70) made. If you were designing Arbor or Unstall, how would you decide which lessons become hard gates and which stay as soft notes the model can weigh, and could the system learn to make that call itself?

## Sources

- [Memory as Program (arXiv abstract)](https://arxiv.org/abs/2612.38570)
- [Memory as Program (arXiv HTML, full text)](https://arxiv.org/html/2612.38570v1)
- [Hugging Face paper page and comments](https://huggingface.co/papers/2612.38570)
- [AI Weekly: A*STAR "Memory as Program" hits 68.7% on WebArena with GPT-5](https://aiweekly.co/alerts/astar-memory-as-program-expresses-llm-agent-memory-as-executable-programs-hits)
- [OpenTrain reproducibility page for MemAP](https://www.opentrain.ai/papers/memory-as-program-should-agents-run-their-experience-instead-of-rereading-it--arxiv-2612.38570/)
- [Your agent keeps rereading its notes; it should run them instead (Medium explainer)](https://ai.plainenglish.io/your-agent-keeps-rereading-its-notes-it-should-run-them-instead-777577cd7192)
- [Hugging Face Daily Papers, December 24 and 25, 2026 (Trendoday mirror)](https://trendoday.com/hugging-face/papers/2026/12/25)
- [TechCrunch: Mem0 raises $24M to build the memory layer for AI apps](https://techcrunch.com/2025/10/28/mem0-raises-24m-from-yc-peak-xv-and-basis-set-to-build-the-memory-layer-for-ai-apps)
- [A-Mem: Agentic Memory for LLM Agents (NeurIPS 2025)](https://proceedings.neurips.cc/paper_files/paper/2025/hash/19909c36f51abc4856b4560aff3d36d6-Abstract-Conference.html)
- [Anthropic: Donating Agent Skills to the Agentic AI Foundation](https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation)
- [Anthropic Engineering: Equipping agents for the real world with Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)
- [Steel.dev WebArena leaderboard](https://leaderboard.steel.dev/leaderboards/webarena)
