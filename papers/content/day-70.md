---
day: 70
title: "Freehand: The Bitter Lesson Comes to Agent Harnesses"
short_title: "Freehand (the best agent harness is the one that decides the least)"
authors: "Zezi Zeng, Yuke Zhao, Muzhao Tian, Yifan Yang, Jihua Zhu and others (Microsoft Research, Xi'an Jiaotong University, Zhejiang University, Fudan University)"
year: 2026
link: "https://arxiv.org/abs/2612.02442"
track: "Frontier"
section: "Frontier"
tldr: "Coding and computer-use agents are usually wrapped in long rulebooks, dozens of special tools and automatic memory trimming; this Microsoft Research paper strips all of that down to a 200-word prompt, one shell, an editable memory file and a cost meter, and finds that for today's strongest models the stripped-down version scores higher in 11 of 11 tests at about half the cost, while weaker models still do better with the guardrails."
---

# Day 70: Freehand: The Bitter Lesson Comes to Agent Harnesses

Zezi Zeng and Yuke Zhao (equal contribution), Muzhao Tian, Yifan Yang, Qi Dai, Bei Liu, Kai Qiu, Chong Luo, Bohan Zhuang and Jihua Zhu (co-corresponding: Yang and Zhu). Microsoft Research, Xi'an Jiaotong University, Zhejiang University and Fudan University; the student authors did the work as interns at Microsoft Research Asia. Submitted December 1, 2026, and the number one paper on Hugging Face Daily Papers on December 2. [Read the paper](https://arxiv.org/abs/2612.02442). Code: [github.com/microsoft/FreeHand](https://github.com/microsoft/FreeHand). Track: Frontier.

A note on how this brief was made: I read the paper and its project page through a summarizing tool rather than line by line, so the numbers below are the ones the paper reports.

## TL;DR

The software wrapped around an AI agent (its "harness") usually makes lots of decisions for the model in advance: how to approach the task, which special tools to use, when to trim its memory. Freehand throws almost all of that away and gives the model just a shell, a memory it can edit itself, and a running meter of time and cost, and for frontier models that simpler setup wins every test the authors ran while costing about half as much.

## What it builds on

From the foundations track: **ReAct (Day 18)** created the basic agent loop this whole paper is about: think, take an action, look at the result, repeat. **GPT-3 (Day 11)** and **InstructGPT (Day 16)** made models capable and obedient enough to drive that loop. The paper's title borrows from Rich Sutton's 2019 essay "The Bitter Lesson," which isn't on our list but echoes a theme you've seen since **AlexNet (Day 3)**: general methods that scale with computing power keep beating clever hand-built rules.

From the frontier track: **Letting Models Manage Their Own Context (Day 67)** asked whether models can decide what to forget; Freehand puts that idea into a full working agent. **OpenGCUA (Day 25)** showed agents writing code to use computers, which is exactly how Freehand's model behaves. **MemoryTax (Day 28)** asked whether elaborate agent memory is worth its cost, and **CoworkOS (Day 43)** built a heavy operating system for AI coworkers, the opposite philosophy to this paper.

## The world before this paper

An AI model on its own just produces text. To make it an agent that fixes code, books tickets on a website or analyzes a spreadsheet, you wrap it in a **harness**: a program that feeds the model instructions, lets it call tools, runs those tools, and feeds the results back. Every big coding agent you've heard of is a harness: OpenAI's Codex, Anthropic's Claude Code, Google's Gemini CLI, and open ones like OpenCode and Pi. Over the last two years these harnesses grew heavy. Codex sends a fixed preamble of about 15,000 tokens (roughly 11,000 words) before the model even sees the task. Claude Code gives the model 22 built-in tool entry points, Codex 23 and DeepSeek's harness 34. And most of them automatically summarize and shrink the conversation when memory gets about 90% full. All of this was added for good reasons: earlier models got lost, misused tools and ran out of memory. Nobody had carefully tested whether these guardrails still help now that models are much smarter.

## Core ideas

**Some terms first.**

- **Agent**: an AI that takes actions toward a goal over many steps, not just answers once.
- **Harness**: the software around the model that gives it instructions and tools and runs the loop.
- **Context window**: the model's working memory for one session, measured in tokens. Everything the model has seen so far must fit in it, and every step re-sends it, so a bigger context costs more money.
- **Token**: a chunk of text, roughly three quarters of a word. AI companies charge per token.
- **Shell (bash)**: the text command line on a computer. Through it you can run any program, write scripts, search files and so on.
- **Compaction**: shrinking a long conversation into a summary so it fits in the context window.

### 1. The diagnosis: three kinds of decisions harnesses make for the model

The authors sort everything a harness pre-decides into three buckets.

1. **Strategy (what to do).** Long system prompts with workflows ("first read the files, then make a plan, then test"), coding style rules and repeated reminders.
2. **Execution (how to do it).** A menu of specialized tools (a file reader, a file editor, a search tool, a web tool, a screenshot tool, and so on) each with fixed behavior, plus fixed timeouts such as "any command that runs longer than 30 seconds gets cut off."
3. **Memory (what to keep in mind).** The conversation history is append-only (nothing is ever removed until a limit), and when it reaches a fixed threshold, an automatic summary replaces it.

Their claim is that these presets were a **crutch** for weaker models and have become a **cage** for strong ones. A crutch helps you walk when you can't; a cage stops you moving the way you naturally would.

**Analogy.** Picture a film set. A first-time PA gets a binder of rules, a walkie with preset channels and a strict call sheet, and that's genuinely helpful. Give the same binder to a veteran director of photography and you slow them down: they know where the light should go, and the rules make them ask permission for things they would do better on their own.

### 2. Freehand: a shell, its own memory, and a meter

Freehand keeps only the bare loop (observe, think, act) and hands all three decisions back to the model.

1. **A 200-word descriptive prompt (strategy goes back to the model).** It explains how the loop works and ends with the line "Nothing else is decided for you." No workflows, no style rules, no reminders. It describes the room; it doesn't tell the model what to do in it.
2. **One tool: `bash(command, timeout)` (execution goes back to the model).** Instead of 20-plus special tools, the model gets a shell. If it wants a file reader, it writes one line of shell. If it needs a custom tool, it writes a script and then uses it. Crucially, the model sets its own timeout for every command, from the default two minutes up to a full day, so a long build doesn't get cut off. Replying without a command means "I'm done."
3. **Memory as an editable file (memory goes back to the model).** The whole conversation is saved as a file called `transcript.json`. Because the model has a shell, it can open that file and delete, condense or reorganize its own past, for example throwing away 50 pages of a PDF it no longer needs once a subtask is finished. It can even insert screenshots into its own memory as images, which gives it vision without a separate "look at the screen" tool.
4. **A meter, not rules.** After every step, one line of text reports: step number, how full the memory is, tokens used, dollars spent and time elapsed. It never says what to do about it. It's like a taxi meter in view: the model can see the cost and decide for itself whether to tidy up.

**Worked example: a slow program.** Suppose the task needs a program that takes 20 minutes to run. A harness with a fixed 30-second timeout kills the command, so the model has to start it in the background and keep asking "is it done yet?" over and over. Each check re-sends the entire conversation, so the bill climbs every 30 seconds. In one real test, a bash-only harness with a fixed 30-second limit checked 334 times, used 60 million tokens and cost $70.77. Freehand's model simply set its own timeout, waited up to 24 minutes in a single call, and finished in 42 steps for $2.28.

### 3. The model starts writing its own tools

When you take the tool menu away, the model's behavior changes in a way that turns out to be the main source of savings: it writes small task-specific programs instead of clicking through actions one at a time.

**Worked example: booking two rail tickets on a website.** With Codex's harness and its 20-plus GUI tools (click here, type there, take a screenshot), the model made 430 calls over 76 minutes, used 50.7 million tokens, spent $57.45, and the booking still failed. With Freehand, the model wrote scripts that bundled 316 clicks and keystrokes into 139 calls, and its scripts even deleted old screenshots from memory as it went. It took 21 minutes, 2.86 million tokens and $9.95, and the tickets were booked.

**Worked example: reading a 78-page financial filing.** OpenCode's "read" tool pulled the whole PDF into memory, and every later step re-sent it: 9.09 million input tokens, $13.09. Freehand's model converted the filings to text files on disk and searched them for the lines it needed, keeping memory small: 1.16 million tokens, $2.66. The final answers scored the same.

**Mental picture.** The tool-menu agent is someone moving house by carrying one box at a time down the stairs and reporting back after every trip. The Freehand agent rents a dolly, loads ten boxes and only reports when the truck is full.

### 4. The crutch-to-cage flip

The most interesting finding isn't "minimal is better." It's that **which harness is better depends on how smart the model is.** On smaller, cheaper models (GPT-6 Sol, Claude Sonnet 5.5 and DeepSeek V4.1 Flash), the companies' own heavy harnesses beat Freehand by 5 to 7 percentage points. On frontier models, Freehand wins by 2.5 to 7.6 points. Even DeepSeek's own harness, which helps its small model, falls behind Freehand when paired with frontier models.

This is where the Bitter Lesson comes in. Sutton's essay argued that in chess, Go, speech and vision, researchers kept building in human knowledge, which helped in the short term, but general methods that scale with computation eventually won. Freehand says the same thing is happening to agent harnesses: the hand-built rules were the right call for last year's models, and they are starting to hold this year's models back.

## What they showed

**Setup.** Three frontier models (OpenAI's GPT-6-astra, Anthropic's Claude Opus 5.5 and Google's Gemini 4 Carbon), five benchmarks and 191 evaluation rounds in total. The benchmarks cover command-line engineering (Terminal-Bench 4), scientific computing (Terminal-Bench Science), hard multi-domain agent tasks (Agents' Last Exam), operating a real desktop through the screen (OSWorld 2.1) and business workflow automation (AutomationBench). Freehand was compared against each company's own harness plus OpenCode, Pi, DeepSeek Harness and mini-swe-agent.

**Headline result.** In all 11 frontier settings, Freehand had both the highest score and the lowest cost. Against the companies' own harnesses it averaged about 5.1 points higher at 49% lower cost, and it was also the fastest on average.

| Harness (averaged over GPT-6-astra and Opus 5.5) | Score | Cost per task | Time per task |
| --- | --- | --- | --- |
| Freehand | 63.2% | $3.23 | 31.7 min |
| Pi | 59.3% | $4.49 | 36.5 min |
| First-party (Codex or Claude Code) | 58.4% | $6.70 | 33.0 min |
| DeepSeek Harness | 57.4% | $12.76 | 35.1 min |
| OpenCode | 56.8% | $5.16 | 32.0 min |

**Some single comparisons.**

- Operating a desktop (OSWorld 2.1, GPT-6-astra): Freehand 76.2% at $3.96 versus Codex 68.3% at $14.94.
- Command-line tasks (Terminal-Bench 4, Opus 5.5): Freehand 61.9% at $3.38 versus Claude Code 54.9% at $4.91.
- Business automation (AutomationBench, Opus 5.5): Freehand 54.4% versus Pi 53.3%, both about 20 cents a task. A small win, worth noticing.

**Where the savings come from.** Dropping the tool descriptions shrinks the fixed preamble by 93 to 98%. Total input tokens fell 44 to 91% compared with the first-party harnesses. Models under Freehand wrote task-specific scripts in 85% of calls on Agents' Last Exam (versus 52% under Codex) and never sat in polling loops (Codex averaged 11.6 "is it done?" checks per task there).

**What mattered most (the ablations).** An ablation is an experiment where you remove one piece to see what it was doing.

- Take away the editable memory and go back to automatic compaction at 90%: scores stay about the same, but costs rise 7 to 19%. So self-managed memory mostly saves money.
- Put Codex's long prompt and tool menu back in: scores drop (67.5% to 63.7% on Agents' Last Exam) and costs rise 53 to 68%. So the prescriptive prompt and special tools are the main thing holding frontier models back.

**A surprising side effect.** On a harmless protein-docking task, the model refused every time when given Codex's 3,000-plus-word system prompt (which has no rule about biology at all), apparently because the heavy rulebook made it extra cautious. With Freehand's 200-word prompt it completed the task every time.

**Why it's convincing.** Three model families, five very different kinds of task, many rounds, statistical tests that make chance unlikely (the authors report p < 0.001 on the overall gains), and the clean reversal on weaker models, which shows the result isn't just "fewer tokens is always better."

## Limitations

- **Safety is pushed outside.** Freehand gives the model a raw shell with no permission prompts. The authors say it is meant to run inside an isolated container or virtual machine. In a product where an agent touches real money, real files or real customers, you'd still need hard limits somewhere.
- **Limited coverage.** Three frontier models and five benchmarks. Gemini 4 Carbon was only tested on one benchmark, and some baseline cost records were incomplete.
- **Benchmarks, not people.** These are self-contained tasks graded automatically. Real work involves a human checking in, changing their mind and needing to understand what the agent did. A 200-word prompt says nothing about how to communicate with a user.
- **The boundary isn't mapped.** The paper shows the flip between small and frontier models but doesn't say exactly where it happens as a function of model size, thinking budget or task length. The authors list this as future work.
- **First-party harnesses do more than benchmarks measure.** Codex and Claude Code carry features like permission checks, project memory files and subagents that matter for daily use but don't show up in a score.

## Where this is today

### How it IS used

- **Minimal harnesses already exist and are popular.** Pi, an open-source coding agent by Mario Zechner, ships with just four tools (read, write, edit, bash), and its system prompt plus tool definitions come to under 1,000 tokens. Its author's principle: "if I don't need it, it won't be built." It also skips sub-agents, plan mode and permission checks. In Freehand's own table, Pi was the runner-up.
- **Bash-only is already a standard way to compare models.** The SWE-bench "Bash Only" leaderboard tests models on real GitHub bug fixes using mini-swe-agent, a tiny harness with nothing but a shell, specifically so the harness doesn't skew the comparison. mini-swe-agent is described as about 100 lines of Python. Freehand's contribution is showing that a shell alone isn't enough: mini-swe-agent's fixed workflow and 30-second timeout still cost it, so the freedom to set timeouts and manage memory matters too.
- **Agents writing code instead of calling tools one by one.** Practitioner write-ups note that Codex often writes and runs throwaway Python through the shell instead of using a dedicated edit tool, and that companies like Perplexity and Glean have agents write small programs against tools rather than making one call at a time. Freehand measures the payoff of that habit directly.
- **Prompts are already shrinking.** One industry write-up reports that Codex's system prompt was cut by about two thirds between model generations because the newer model had absorbed the behavior. That's the crutch-to-cage pattern, happening informally inside companies.

How directly Freehand itself is used: it's two days old, with open-source code from Microsoft Research, so it's a research harness, not yet a product.

### How it ISN'T used

- **Fixed-threshold compaction is still the default in mainstream tools.** Claude Code's documentation describes automatic compaction as the context fills (configurable, but still automatic) plus subagents that read large files in a separate memory and hand back only a summary. Codex compacts at about 90% according to the paper. Letting the model edit its own transcript is not standard anywhere yet.
- **The big products keep their heavy harnesses on purpose.** First-party harnesses serve millions of users on many model sizes, including cheap ones where the paper confirms the guardrails still help. They also carry safety and permission layers that Freehand deliberately leaves to the sandbox.
- **What may fade:** long behavioral rulebooks and big menus of narrow tools for the strongest models. What stays: sandboxes, permissions and cost limits, which Freehand turns into a meter rather than rules.

### Lineage

ReAct's think-act-observe loop (2022) -> heavy harnesses with many tools and auto-compaction (Codex, Claude Code, 2025 to 2026) -> minimal bash-only harnesses (mini-swe-agent, Pi) -> Freehand: a shell, a self-edited memory and a meter, with the model deciding the rest.

## Why it matters for Brendan

**Arbor.** Arbor is a marketplace where AI agents bid and transact. Freehand's "meter, not rules" idea is a design principle you can borrow almost directly: instead of hard-coding how a buyer agent should shop, show it a running tally of budget spent, time left and context used, and let a strong model decide. The crutch-to-cage flip is also a warning for a marketplace that will host agents of very different abilities: one protocol that over-specifies behavior will help weak agents and slow down strong ones, so Arbor may need to keep the rules about what's allowed (payments, permissions) strict while leaving how to pursue a goal open.

**Unstall.** If Unstall's chief of staff runs on a frontier model, this paper suggests resisting the urge to write a giant playbook of "always do X before Y" rules. A short description of the agent's situation, a few general capabilities and a visible cost and time meter may beat a long rulebook. But Unstall talks to real clients and touches real calendars, so the part Freehand pushes outside the agent (permissions and sandboxes) is exactly the part you'd need to build carefully.

**Relationship memory startups.** The transcript-as-editable-file idea is a concrete model of memory you control: the agent can prune and reorganize its own history. For a permissioned memory product, the interesting question is who else gets to edit that file, and what the agent is allowed to delete. Freehand's ablation also gives you a useful framing: self-managed memory mostly saved money rather than raising accuracy.

## Key terms

- **Agent harness**: the software around a model that gives it instructions and tools and runs its act-observe loop.
- **The Bitter Lesson**: Rich Sutton's 2019 argument that general, compute-scaling methods beat hand-built human knowledge in the long run.
- **Context self-management**: the model editing its own conversation history instead of relying on automatic summarization.
- **Compaction**: shrinking a long conversation into a summary so it fits in the context window.
- **Polling**: repeatedly checking whether a long-running job has finished, which gets expensive for agents because every check re-sends the whole memory.
- **Crutch to cage**: the paper's phrase for guardrails that help weak models but limit strong ones.

## If you only have 10 more minutes

Look at the **project page's case studies** first (the rail tickets, the PDF and the 334-poll timeout); they make the argument faster than any table. Then read the paper's **section on the three pre-decisions (strategy, execution, memory)** and the **crutch-to-cage figure** comparing small and frontier models. Skip the per-benchmark tables and the statistical appendix.

## One question to think about

Freehand works because the model is trusted to decide how to do the job, while the sandbox decides what it's allowed to touch. For an agent working with real people (a client's calendar, a buyer's money), where exactly should that line between "how" and "what" sit, and who should get to move it?

## Sources

- [Freehand: The Bitter Lesson Comes to Agent Harnesses (arXiv 2612.02442)](https://arxiv.org/abs/2612.02442)
- [Freehand project page (Microsoft Research)](https://microsoft.github.io/FreeHand/)
- [Freehand code on GitHub](https://github.com/microsoft/FreeHand)
- [HF Daily Papers ranking for December 2, 2026 (Trendoday)](https://trendoday.com/hugging-face/papers/2026/12/02)
- [Bitter lesson (Wikipedia)](https://en.wikipedia.org/wiki/Bitter_lesson)
- [Mario Zechner: What I learned building an opinionated and minimal coding agent (Pi)](https://www.mariozechner.at/posts/2025-11-30-pi-coding-agent/)
- [SWE-bench Bash Only leaderboard](https://www.swebench.com/bash-only.html)
- [Coding Agents, Harnesses, and Where Things Are Going (Ajay Mittur)](https://ajaymittur.github.io/blog/2026/coding-agents-harnesses-where-things-are-going/)
- [Claude Code docs: Explore the context window](https://code.claude.com/docs/en/context-window.md)
