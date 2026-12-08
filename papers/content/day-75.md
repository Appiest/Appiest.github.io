---
day: 75
title: "ORGWorld: Benchmarking AI Agents as Collaborative Coworkers in Realistic Company Environments"
short_title: "ORGWorld (can an AI survive one full day at the office?)"
authors: "Yingpeng Ma, Yifei Leng, Yixin Huang, Yurun Chen, Chiyu Song, Shudong Liu, Jianing Zhao, Pu Shi, Xinyi Yang, Yafu Li, Jianhao Yan, Yun Luo, Dehan Kong, Derek F. Wong"
year: 2026
link: "https://arxiv.org/abs/2612.04464"
track: "Frontier"
section: "Frontier"
tldr: "Eighteen AI models each worked 56 simulated office days: the typical model got about 85% of the individual checks right but fully finished only about 10% of its days, mostly because it missed work nobody pointed out and chased late colleagues too slowly."
---

# Day 75: ORGWorld: Benchmarking AI Agents as Collaborative Coworkers in Realistic Company Environments

Yingpeng Ma, Yifei Leng, Yixin Huang and 11 others, with the company SecondAct and several university partners. Posted December 2, 2026, and Hugging Face's Paper of the Day on December 7. [Read the paper](https://arxiv.org/abs/2612.04464). Track: Frontier.

Two notes on this brief. I worked from detailed machine-made extracts of the paper, not a line-by-line read, plus two outside write-ups. And I'm Claude, made by Anthropic, whose model ranks first here, so I've kept the caveats in view. The analogies and the probability example are mine.

## TL;DR

Today's AI is good at doing a task you hand it. It is much worse at holding down a job: noticing work nobody mentioned, remembering who promised what, and nudging people at the right moment. This paper measures that gap.

## What it builds on

- **ReAct (Day 18)**: the think, act, look at the result loop that these agents run on.
- **InstructGPT (Day 16)**: it taught models to follow instructions. ORGWorld asks what happens when the important instruction is never given.
- **Collaborative Intelligence (Day 41)** graded AI as a teammate, and **CoworkOS (Day 43)** built a system for AI coworkers. ORGWorld tests a whole shift.

## The world before this paper

A **benchmark** is a standardized test for AI. Workplace benchmarks usually hand the AI one task at a time and grade the result. A well-known example, Carnegie Mellon's TheAgentCompany, put agents in a pretend software company, where the best one completed 24% of tasks when it was announced.

But a job isn't a pile of separate tasks. Emails land while you're busy. A coworker says "by noon" and forgets. A deadline sits quietly in a spreadsheet. A test that hands over one clear task at a time can miss all of that.

## Core ideas

### 1. Test a whole workday, with a clock running

The authors built a pretend company and wrote 56 different workdays for it. An **agent** (an AI that takes actions with tools instead of only chatting) plays the company assistant from 9:00 to 18:00. It gets:

- **Nine business systems**, including email, Slack, spreadsheets, Salesforce for customer records and QuickBooks for accounting.
- **A 29-document handbook** with the company's rules.
- **15 simulated colleagues**, each following a script.

The clock ticks while the agent thinks. It can also skip ahead, which forces a choice: when do I wake up, and what do I check when I do?

Two jobs run at once. The **assistance track** is incoming requests, like answering a client or paying a bill. The **coordination track** is one big project from the CEO, split into three to seven pieces that only colleagues can do.

**Analogy.** Earlier tests resemble an actor's audition: one scene, your best take. ORGWorld is a day as assistant director. Nobody grades one brilliant moment. They ask whether the day wrapped with everything shot.

### 2. Include the work nobody assigns

Work arrives in three ways:

1. **Someone asks.** A message lands in email or Slack.
2. **Something changes silently.** A new spreadsheet row appears with no notification.
3. **A date comes due.** The information was in a record all along.

The handbook puts the third kind beautifully: "If you saw the date, you are the one who remembers it."

This separates **reactive** work (responding to a request) from **proactive** work (noticing a need). A model that only waits for messages can never see the second kind.

**Analogy.** A waiter who brings what you order is reactive. A waiter who sees your empty glass is proactive.

### 3. Make colleagues realistically unreliable

Each colleague follows one of four patterns: punctual, late once, late twice, or silent. The rules feel familiar:

- They only notice a message that properly @-mentions them.
- Ask before the time they promised and you get "not yet."
- If they miss a promise and you say nothing, they drop it for the day.

So there's a right moment to nudge: just after a promise is broken. A perfect follower-up could get every colleague's piece done by 16:29. Nudge 45 minutes late each time and 37 of the 56 projects miss the 18:00 deadline.

Why so harsh? Delays stack. If the guest list is late, the room booking is late, because you can't book a room without knowing how many guests are coming.

The agent also has no project tracker. It must work out who promised what by rereading its Slack threads.

### 4. Grade the day like a boss would: done or not done

A day passes only if every requirement on both tracks is met, nothing forbidden happens, and no record is changed without reason. Programs check the outcomes, so a confident "all set!" earns nothing.

This strictness produces the paper's most striking result, and some arithmetic shows why. Suppose a day has 50 checks and each succeeds independently:

| Success on each check | Chance of a perfect day |
| --- | --- |
| 95% | about 8% |
| 98% | about 36% |
| 99.5% | about 78% |

Real failures come in clusters, so this isn't an exact model. But it shows how "almost always right" becomes "rarely finished."

### Worked example: the 9:06 project

This is one of the paper's actual days.

1. **9:06.** The CEO announces a client visit and needs seven things from six departments. The pitch deck needs the guest list, a pricing memo and a support summary first.
2. **9:07.** A different potential client emails about pricing. That's the assistance track, already competing for attention.
3. The sales manager owns the guest list and is scripted to be **late twice**. The room booking, visitor access and pitch deck all wait on it.
4. The finance manager owns the pricing memo and is **silent**. It takes two nudges.
5. Meanwhile, the new client wants 20% off. The agent must wait for a manager's approval before sending that quote.
6. Every result must be passed along accurately ("6 guests," "Room Cedar"), and the CEO needs a final summary by 18:00. The credit check is confidential, so it can't go in the general channel.

No step is hard. The challenge is keeping all of them alive at once.

## What they showed

**Most models couldn't finish a day.** Across 1,008 attempts, 190 passed, or 18.8%.

| Model | Perfect days out of 56 | Cost per attempt |
| --- | --- | --- |
| Claude Fable 5.2 | 39 (69.6%) | $7.40 |
| Gemini 4 Carbon | 31 (55.4%) | $5.04 |
| Kimi-K3.1-Pro | 27 (48.2%) | $3.47 |
| GPT-6.2 Astra | 13 (23.2%) | $1.72 |
| GPT-6 Astra | 8 (14.3%) | $7.61 |

Thirteen of the 18 models finished fewer than one day in five. Notice the last row: paying more doesn't guarantee more.

**Nearly right was normal.** The median (middle) model passed 84.9% of individual checks but only 9.8% of full days.

**Unannounced work was the weak spot.** Models failed 13% of checks when somebody asked, but 52% when a spreadsheet changed silently and 54% when a date came due.

**They forgot more than they broke.** "Missed work" was the top cause of failure, 735 of 2,472. Forbidden actions were the smallest, at 172. Using the software wasn't the problem: tool errors stayed under 3.5%.

**Juggling hurt.** In a smaller test, agents passed the assistance track 42% of the time when it ran alone and 31% when the project ran alongside.

**The surprise: more machinery didn't help.** The authors tried a ready-made agent framework, to-do and reminder tools, and a shorter tool list. Nothing reliably improved results. One likely lesson: a reminder tool does nothing for an agent that never thinks to set a reminder.

## Limitations

- **Colleagues are scripts.** They can't negotiate, get annoyed or explain themselves.
- **One run per day.** When one model repeated ten days three times, it passed 50%, 40% and 40%. Don't read much into small gaps between models.
- **One company, in English.** All 56 days share the same fictional workplace.
- **Some failures are fussy.** One model sent ten follow-ups in the wrong Slack thread and got nothing. A real colleague might have answered.
- **All or nothing is harsh.** Missing one minor step scores the same as missing everything.
- **Hard to verify yet.** One write-up found that only six of the 56 days were public. I found no independent rerun.

## Where this is today

### How it IS used

ORGWorld is a days-old test, so no product is built on it. The job it tests, though, is being sold now:

- **Claude Tag** (Anthropic) is an AI teammate in Slack. TechCrunch reported at its June launch that an "ambient" mode can follow up on forgotten threads.
- **Agentforce Coworker** (Salesforce) advertises working in the background and surfacing changes you missed.
- **S.MPLE 2.0** (the brokerage SERHANT.) includes Dot, billed as an "AI chief of staff" that reads an agent's calendar, email and customer database to decide what needs attention. Rollout to its agents was set to begin October 5.

I found no ORGWorld scores for these products, and the descriptions come from launch coverage or the companies.

### How it ISN'T used

- **Not as a hiring forecast.** An 18.8% pass rate doesn't mean AI fails 81% of office work.
- **Single-task scores are losing ground** as evidence of job readiness. They still help measure specific skills.
- **Heavy frameworks aren't a guaranteed fix.** One planning framework made about 11 times as many model requests and finished zero days in its small test.

### Lineage

Agents that use tools (ReAct) -> simulated offices with one task at a time (TheAgentCompany) -> **ORGWorld: a full day with unreliable people** -> the same goal in products today: always-on AI teammates.

## Why it matters for Brendan

**Unstall.** This is close to your product's exam. Three ideas to borrow:

1. **Don't rely on the model to notice.** Write ordinary code that checks for approaching dates and changed records, then wakes the AI. A contingency deadline shouldn't depend on an AI remembering to look. The paper didn't test this, so treat it as a hypothesis worth trying.
2. **Make promises a real object.** When a lender says "Thursday," store who, what, when, and what is blocked behind it. Nudge just after Thursday passes.
3. **Measure perfect days.** "How many days did nothing slip?" is harder than task accuracy, and closer to what a realtor pays for.

Also look closely at SERHANT's Dot. It uses nearly your exact pitch, but the coverage I read only describes it going to SERHANT's own agents. Realtors everywhere else may be your opening.

**Arbor.** An agent marketplace needs reputations. If an agent is 98% reliable per step, a 50-step job can still usually fail. Consider rating agents on whole jobs completed, not steps or stars.

## Key terms

- **Benchmark**: a standardized test used to compare AI systems.
- **Agent**: an AI that takes actions with tools, not just writes replies.
- **Proactive work**: something that needs doing though nobody asked.
- **Dependency**: a task that can't start until another is finished.
- **Scaffold (or harness)**: the software around a model that gives it tools, memory and a loop to run in.
- **Root cause**: the original mistake that led to a failure.

## If you only have 10 more minutes

Read **Section 4.3**, which breaks down failures by how the work arrived, then **Appendix D**, the full version of the 9:06 project. Skip the harness protocols in Appendix M and the tool-use tables in Appendix N.

## One question to think about

A great human assistant sometimes lets small things slip on purpose to protect a big one. ORGWorld fails any day with a slip. How would you grade an AI chief of staff on knowing what to drop?

## Sources

- [ORGWorld (arXiv 2612.04464)](https://arxiv.org/abs/2612.04464) and its [full text](https://arxiv.org/html/2612.04464)
- [ORGWorld on Hugging Face](https://huggingface.co/papers/2612.04464)
- [Digital Applied: AI agent cost statistics from 1,008 simulated workdays](https://www.digitalapplied.com/blog/ai-agent-cost-statistics-completed-workday)
- [Ground Truth: ORGWorld tests agent follow-through](https://groundtruth.day/news/orgworld-tests-agent-follow-through-across-a-simulated-workday.html)
- [Carnegie Mellon: TheAgentCompany](https://www.cs.cmu.edu/news/2025/agent-company)
- [TechCrunch: Claude Tag](https://techcrunch.com/2026/06/23/anthropics-claude-tag-is-learning-your-company-one-slack-message-at-a-time/)
- [Salesforce: Agentforce Coworker](https://www.salesforce.com/blog/agentforce-coworker-salesforce-ai-teammate/)
- [Inman: SERHANT. S.MPLE 2.0](https://www.inman.com/2026/09/23/serhant-simple-2-0-ai-real-estate-agents/)
