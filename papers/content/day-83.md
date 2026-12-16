---
day: 83
title: "More Agents, More Echo: Why LLM Multi-Agent Systems Overlook What Only One Agent Knows"
short_title: "More Agents, More Echo (why AI teams drown out the one agent who knows the answer)"
authors: "Enhao Huang, Nanjun Zhou, Yiming Li, Mengze Hong, Benying Tan, Zhan Qin, Kui Ren (Zhejiang University, Nanyang Technological University, Hong Kong Polytechnic University, Guilin University of Electronic Technology)"
year: 2026
link: "https://arxiv.org/abs/2612.24280"
track: "Frontier"
section: "Frontier"
tldr: "When a team of AI agents discusses a decision, every agent repeats the facts they all share, so the one fact that only a single agent holds gets outvoted, and adding agents makes it worse (accuracy falls from 30% to 10% going from 4 to 17 agents); the fix is a tiny back-channel where agents swap 8-byte fingerprints of what they know and then say only what others are missing, which lifts accuracy to over 90% while using fewer tokens."
---

# Day 83: More Agents, More Echo: Why LLM Multi-Agent Systems Overlook What Only One Agent Knows

Enhao Huang, Nanjun Zhou, Yiming Li, Mengze Hong, Benying Tan, Zhan Qin and Kui Ren, mostly from Zhejiang University's State Key Laboratory of Blockchain and Data Security, with Nanyang Technological University, Hong Kong Polytechnic University and Guilin University of Electronic Technology. Submitted to arXiv on December 15, 2026, and listed on Hugging Face Daily Papers the same day. [Read the paper](https://arxiv.org/abs/2612.24280). Track: Frontier.

A note on this brief: I read the full paper, including the appendix experiments, proofs and prompts. The worked example in Core idea 3 is the paper's own (its Figure 2); the "dinner party" example and the analogies are mine. Every result number is the paper's.

## TL;DR

A team of AI agents behaves like a meeting where everyone keeps repeating what everyone already knows, so the one person with the crucial fact gets drowned out; the cure is to let each agent quickly see who already knows what, so each fact gets said exactly once.

## What it builds on

- **Attention Is All You Need (Day 9) and GPT-3 (Day 11)**: every agent here is a Transformer language model (Gemma, Ministral, GPT-6 Luna, Qwen3.6-Plus).
- **ReAct (Day 18)**: the "agent" idea, a language model that reasons and takes actions, is what gets multiplied into teams.
- **RAG (Day 14)**: one of the tests spreads real web documents across agents, like a team of retrieval-augmented researchers.
- Recent frontier days: **Herding in AI agent crowds (Day 29)** showed agents pile onto early favorites. **DynaFlow (Day 34)** asked when a team of agents is even worth it. **Judgment Calls (Day 48)** showed people absorb an agent's opinions. Today's paper names a different, more structural failure: not copying opinions, but repeating facts.

## The world before this paper

Agent products are going "wide." Manus's Wide Research spins up many parallel sub-agents, Kimi's Agent Swarm can run up to 100, and Claude Code has experimental agent teams where teammates message each other. The whole point of a team is that knowledge is split up: different agents read different documents, hold different tools or permissions, or represent different parties. Then the team has to bring those scattered pieces together to make a decision. A 2026 ICML paper called **HiddenBench** (Li, Naito and Shirado) tested this and found a shocking gap: a single agent given all the facts got the right answer 80.7% of the time, but a team of agents with the same facts split between them got only 30.1%, and bigger teams did worse. Fixes people tried (prompts like "share everything," "remember that others know different things," secretaries that summarize, smart orchestrators) helped somewhat but didn't explain *why* teams fail. This paper explains the why and offers a simple fix.

## Core ideas

### 1. The hidden-profile trap: a famous human failure, now in AI teams

**What it is.** In 1985, psychologists Garold Stasser and William Titus ran an experiment that became a classic. They gave a group a decision (say, which job candidate to hire) and split the facts carefully. The facts *everyone* got pointed to candidate X. Each person also got one or two private facts, and only when you put all the private facts together did it become clear candidate Y was better. This setup is called a **hidden profile**: the correct answer is "hidden" because no single member can see it, and the shared information points the wrong way. Human groups fail this test over and over. They talk about what they all already know and pick X.

**How it works in AI teams.** HiddenBench rebuilt this test for AI agents: 65 tasks, each with a scenario, 3 or 4 options, 3 to 8 shared facts that support a wrong option, and one hidden fact per agent. Agents take turns speaking in one or two sentences for 5 rounds, then each votes. The team is scored on how many agents vote for the right answer.

**My example: the dinner party.** Four friends are choosing a restaurant. All four know: Luigi's has great reviews, Luigi's is close, Luigi's has parking. Separately, Ana knows Luigi's is closed for renovation tonight, Ben knows Thai Garden has a table for four at 8, Chloe knows Thai Garden has a vegan menu (which a guest needs), and Dev knows Luigi's raised its prices. Put together, Thai Garden is clearly right. But in conversation, all four keep saying "Luigi's has great reviews," because everyone knows it and it feels safe and agreeable. Ana's crucial fact gets said once, in passing, and the group goes to a closed restaurant.

**Analogy.** A choir where everyone sings the chorus, and one person has a solo line that changes the meaning of the song. Four voices on the chorus drown out one voice on the solo.

### 2. Echo: why adding agents makes it worse

**What it is.** The paper's key concept is **echo**: when an agent tells another agent something that agent already knows. An echo adds no new information, but it still adds *weight*, because language models (and people) treat "I heard this several times" as "this is important or well supported."

**How it works, step by step.**

1. Every agent holds every shared fact. So with 4 agents, each shared fact has 4 potential speakers. A hidden fact has only 1.
2. Suppose each agent mentions any given fact with some fixed probability. Then a shared fact gets mentioned about 4 times as often as a hidden one, even if agents individually *prefer* their hidden facts. With 17 agents, about 17 times as often.
3. The paper proves this: the ratio of "shared mentions" to "hidden mentions" grows in a straight line with the number of agents, no matter how each individual agent behaves. They also prove that once the team passes a certain size, a decision that counts mentions will almost surely pick the wrong answer.
4. They measured it. With Gemma agents, 87% of what agents told each other was already known to the listener with 4 agents, and 98% with 17 agents.
5. Crucially, individual agents are *not* biased toward shared facts: they mentioned 61% of their hidden facts but only 49% of their shared ones. The problem is not any one agent's behavior. It's arithmetic: there are more mouths that can say the shared facts.

This is why the authors call echo "a property of how knowledge is distributed across the system." No single agent can see that distribution, so no prompt that only changes how one agent writes can fix it.

**A useful idea from another field.** Database researchers have long studied **truth discovery**: figuring out the truth from many sources that sometimes disagree, like many websites listing a company's phone number. A classic lesson there: if sources copy each other, counting how many sources say something gives the wrong answer, because copied claims look like independent support they haven't earned. The paper's insight is that agent echo *is* copying. Four agents repeating "Luigi's has great reviews" is one origin, counted four times.

**Analogy.** A rumor that reaches you from five friends feels five times as credible, even if all five heard it from the same person.

### 3. The back-channel: fingerprints of what each agent knows

**What it is.** The fix is to make "who knows what" visible before the discussion starts, so each agent says only what its listeners are missing. Human groups do better at hidden profiles when members are told who has which expertise; this is the machine version of that.

**How it works, step by step.**

1. **Fingerprint every fact.** Each fact is a short piece of text. The system runs it through **SHA-256**, a standard **hash function** (a math recipe that turns any text into a scrambled, fixed-length code; the same text always gives the same code, and different texts almost never collide). It keeps the first 8 bytes, a code like `#3fa1d07e...`. That's the fact's **fingerprint**.
2. **Broadcast.** Before anyone speaks, every agent shares the list of fingerprints for everything it holds. This is the **back-channel**: a side channel of tiny codes, separate from the actual conversation. It costs 8 bytes per fact and needs no AI model call; it's plain code.
3. **Find the missing set.** When it's an agent's turn, it checks each of its facts: is there any listener whose fingerprint list doesn't include this one? Those facts form its **missing set**. Shared facts are never in it, because everyone has them.
4. **Don't repeat.** If an earlier speaker already relayed a fact in this round, skip it.
5. **Speak.** In round 1, each agent posts exactly those facts (or says "I have no information that the others lack"). The paper calls this protocol **Reveal-Missing**. Rounds 2 to 5 are a normal discussion.

**The paper's worked example (its Figure 2).** Four agents, P1 to P4. All four hold shared facts S1, S2, S3. P1 holds hidden fact H1. P2 and P3 both hold H2. P3 also holds H3. P4 holds H4.

- The usual "everyone disclose everything in round 1" approach (called **Reveal-All**) conveys 17 facts: the 3 shared facts 4 times each (12) plus 5 hidden holdings.
- With the back-channel: P1 says H1. P2 says H2 (P1 and P4 lack it). P3 would say H2 and H3, but H2 was just said, so P3 says only H3. P4 says H4. Total: 4 facts, each hidden fact exactly once, no shared fact repeated.
- The fingerprint broadcast for this example costs 17 facts times 8 bytes = 136 bytes.

**When the wording differs.** Fingerprints only match identical text. If two agents hold the same fact in different words, the fingerprints differ. The paper's fallback is a **list**: each agent writes a short list (up to 45 words) of what it holds, and speakers read the others' lists before talking. It's fuzzier but works on paraphrases.

**Analogy.** Before a potluck, everyone posts a one-word note of what they're bringing on a shared board. Nobody shows up with a fourth bowl of potato salad, and the only person bringing dessert doesn't get crowded out.

### 4. Proving the cause, not just the cure

**What it is.** To show that repetition itself causes the failure (not just that their fix happens to work), the authors borrowed another tool from social psychology: **confederates**, scripted participants planted in the group.

**How it works.** They added 1, 3 or 7 scripted agents to a 4-agent discussion. In every round, the confederates did one of three things:

- **Held**: repeat the shared facts the real agents already have.
- **New**: repeat one of the real agents' hidden facts.
- **Filler**: say facts from an unrelated task, the same length, never repeated (to test whether sheer volume of talk matters).

**Results with Gemma:** seven "held" confederates cut accuracy by 11.8 points; "new" confederates *raised* it by 26 to 27 points; filler changed nothing meaningful. So it's not the amount of talk. It's specifically repeating what listeners already hold that pulls the decision toward the wrong answer.

**One more striking finding.** Even in discussions where every hidden fact *was* mentioned at least once, Gemma agents still chose correctly only 44 to 51% of the time. Hearing the crucial fact once isn't enough when the shared facts are heard many times. The fact has to arrive without being drowned out.

## What they showed

**Main test (HiddenBench, 4 agents, accuracy = share of agents voting correctly; higher is better; tokens in thousands per decision):**

| Method | Gemma 4 E4B | Ministral 3 3B | GPT-6 Luna | Qwen3.6-Plus |
| --- | --- | --- | --- | --- |
| Default discussion | 30.0% | 33.5% | 34.7% | 20.7% |
| Informing Asymmetry ("others may know different things") | 36.1% | 38.1% | 76.5% | 35.1% |
| Theory-of-mind prompting | 53.0% | 32.3% | 58.9% | 32.6% |
| Reveal-All (everyone discloses everything in round 1) | 78.5% | 65.9% | 96.0% | 91.9% |
| Consilience (a 2026 smart orchestrator) | 74.7% | 55.6% | 88.7% | 94.1% |
| **Back-channel** | **93.8%** | **73.9%** | **96.8%** | **96.6%** |
| Back-channel tokens vs Default | 22.7k vs 26.7k | 28.5k vs 38.0k | 28.6k vs 34.6k | 51.9k vs 72.6k |

It was the most accurate of 11 methods on all four models, and it used *fewer* tokens than the default discussion. Consilience came close on Qwen but used about 9 times the tokens.

**Notice the frontier models.** GPT-6 Luna and Qwen3.6-Plus, strong reasoning models, fell into the trap just as hard by default (34.7% and 20.7%). Being smarter does not escape the arithmetic.

**More agents.** Adding agents who hold only the shared facts (like adding more people to the dinner party who only know about Luigi's):

- Default accuracy fell from 30.0% with 4 agents to 10.2% with 17.
- Even the original 4 agents, the ones holding the hidden facts, ended at 10.7% with 17 agents, *below* the 13 to 14% they had when voting privately before any discussion. The discussion made them worse than not talking at all.
- The back-channel stayed between 91.3% and 94.9% at every team size and was the cheapest method at every size (at 17 agents: 217k tokens per decision vs 398k for Reveal-All).

**Why knowing holdings matters, not just deduplication.** A middle option, **Reveal-Unique**, skips anything already said in the transcript but doesn't know what listeners hold, so the first speaker still lists all the shared facts once. It scored 85.9%, between Reveal-All (78.5%) and the back-channel (93.8%). So removing repeats recovers about half the gain; knowing what listeners already have recovers the other half.

**Other settings.**

- **Orchestrator and workers** (one boss agent, up to 16 workers each sending one message): the back-channel improved all 18 combinations tested, by up to 36.9 points. Without it, adding workers made the boss *worse* than deciding alone.
- **Latent communication**, where agents pass internal model memory (called a **key-value cache**) instead of text: same trap, same fix.
- **Real web documents** (a version of the BrowseComp-Plus research benchmark): with Gemma, 89.0% vs 41.4% default and 79.1% Reveal-All, with 37% fewer tokens.
- **Reworded facts**: when no two agents hold the same wording, fingerprints can't match. Even then, the back-channel raised Gemma from 28.5% to 71.2%. In a two-agent relay on real documents, the short-list version beat forwarding everything (84.0% vs 76.0% for Gemma) using 2% of the bytes.

**AI teams vs human teams.** Using the same coding method psychologists use for human group transcripts, the authors found 4-agent AI teams actually resist the shared-fact bias *better* than human groups do (about a third of the predicted bias vs a bit over half for humans). But the bias grows with team size, so by 17 agents it's back up near what the math predicts.

## Limitations

- **Synthetic puzzles by design.** In HiddenBench, shared facts always point to the wrong answer. In real life, shared knowledge is often correct. (The fix doesn't hide shared facts; everyone still holds them. It only stops them being repeated. But the dramatic gains are measured on a test built to trap teams.)
- **Facts have to be nameable units.** The method needs knowledge chopped into discrete facts or documents. Real agent knowledge is often messy: a long research trail, an impression, a half-formed hunch. The paper admits knowledge must be "written out" before it can be fingerprinted.
- **Exact-match fingerprints are brittle.** Change one word and the fingerprint changes. The list fallback helps but is weaker in the discussion setting (71.2% vs 93.8%).
- **Assumes honest, cooperative agents.** If an agent lies about what it holds, or is adversarial, the scheme breaks. The authors suggest combining it with truth-discovery reliability weighting.
- **Privacy is not free.** Fingerprints of short facts can be guessed: if I suspect you know "Luigi's is closed," I can hash that sentence and check your list. The paper suggests **private set intersection** (a cryptographic technique that finds what two parties have in common without revealing anything else) for agents from different companies, but doesn't test it.
- **Small, homogeneous teams of models.** Two small open models and two API models, all agents on a team running the same model, English only. Mixed-model teams weren't tested.
- **Fresh preprint.** One day old, not peer reviewed. The authors list code and data on GitHub; I couldn't open the repository from here to confirm what's in it.

## Where this is today

### How it IS used

- **Multi-agent products are real and growing, and they have this structure.** Claude Code's **agent teams** (experimental, off by default) have a lead that coordinates teammates who each have their own context window, message each other through mailboxes, and share a task list; the docs note teammates don't inherit the lead's conversation history. **Kimi's Agent Swarm** runs up to 100 sub-agents under a lead agent, and its sub-agents currently don't talk directly to each other. **Manus Wide Research** runs many parallel general-purpose Manus instances. All of these split knowledge across agents and then have to merge it, which is exactly where this paper says the trap lives.
- **Research benchmarks and fixes.** HiddenBench was published at ICML 2026 and is now the standard test for this failure. Consilience (August 2026) is a calibrated orchestrator that tracks agents' beliefs and the redundancy of messages; this paper beats it at a fraction of the cost.
- **The fingerprint trick itself is old engineering.** Identifying content by a hash so you only send what the other side lacks is how tools like git work. What's new is applying it to agent conversation as a fix for a decision-making bias.

### How it ISN'T used

- **No product I found has a "holdings back-channel."** Current products mostly rely on a lead agent that summarizes, or on agents sharing freely. The paper's results suggest summaries from workers still echo (in their tests, summary relay lost 19 to 31 points as workers were added, without the back-channel).
- **"Just tell the agents to share everything" doesn't work.** The paper's "Share All" prompt actually hurt the smallest model (24.5% vs 33.5% default) and wasted tokens. Full disclosure repeats shared facts once per agent.
- **"More agents is better" is not a safe default.** An influential 2024 paper was titled "More Agents Is All You Need" (for voting on answers). For decisions with spread-out knowledge, this paper shows the opposite.

### Lineage

Human hidden-profile experiments (1985) and "who knows what" (transactive memory) -> truth discovery's lesson that copied sources shouldn't be counted twice -> HiddenBench shows AI teams fail the same way (2026) -> this paper: echo explains why, and an 8-byte fingerprint back-channel fixes it -> what you'd want in agent platforms: a "who already knows what" layer under every team.

## Why it matters for Brendan

**Arbor.** A marketplace where AI agents negotiate is a group of agents each holding private information (a buyer agent knows its budget and needs, seller agents know inventory and constraints). Two lessons. First, if Arbor ever has agents collectively deciding something (a group purchase, ranking offers, an auction with shared signals), echo will push them toward whatever everyone already knows, and the market will under-weight the one agent with the crucial private fact. Second, the paper's privacy suggestion, private set intersection on fingerprints, is a real protocol primitive for Arbor: let two agents learn "what do you have that I lack" without exposing everything they hold. That pairs with what Day 80 (AgentMixerBench) showed about agents oversharing.

**CoMinds.** The hidden-profile trap was discovered in *human* teams, and interdisciplinary teams are its natural habitat: the designer, the engineer and the business person all share the obvious facts, and each holds one specialized insight that gets talked over. The human remedy the paper cites is the same as its machine one: make "who knows what" visible. For CoMinds, that suggests going beyond matching people into teams to giving each team a kickoff artifact that lists what each member uniquely knows, so the specialist's insight is on the table from minute one instead of drowned out.

## Key terms

- **Hidden profile**: a group decision where shared facts point to the wrong answer and only the combination of private facts reveals the right one.
- **Echo**: telling someone something they already know; it adds weight without adding information.
- **Truth discovery**: inferring the truth from many sources, weighing them by origin rather than counting them.
- **Hash / fingerprint**: a short code computed from text; identical text always gives the identical code.
- **Back-channel**: a side channel of fingerprints that lets each agent see who holds which facts before the conversation.
- **Confederate**: a scripted participant planted in an experiment to test what causes an effect.

## If you only have 10 more minutes

Look at **Figure 1** (the whole idea in one picture) and **Figure 2** (the four-agent worked example). Then read the **Introduction** (it's well written and connects AI teams to the psychology), and **Section 4.4**, the scaling experiment, with **Figure 3** showing accuracy collapse as agents are added. Skip the proofs in Section 3.2 and Appendix F unless you want the math, and skip the key-value cache experiments in the appendix.

## One question to think about

The back-channel works because every agent can name exactly what it knows. People can't do that: half of what a specialist knows is intuition they don't realize the others lack. If you were designing CoMinds' team kickoff, what question would you ask each member to surface the "facts only they hold," given that people are bad at noticing which of their knowledge is unusual?

## Sources

- [More Agents, More Echo (arXiv 2612.24280)](https://arxiv.org/abs/2612.24280)
- [Hugging Face Daily Papers, December 15, 2026](https://huggingface.co/papers)
- [HiddenBench: Systematic Failures in Collective Reasoning under Distributed Information in Multi-Agent LLMs (ICML 2026, PMLR)](https://proceedings.mlr.press/v306/li26ej.html)
- [Consilience: Conformally Calibrated Communication Control for Hidden-Profile Multi-Agent Reasoning (arXiv 2608.20564)](https://arxiv.org/pdf/2608.20564)
- [Claude Code docs: Orchestrate teams of Claude Code sessions](https://code.claude.com/docs/en/agent-teams)
- [Kimi: Agent Swarm](https://www.kimi.com/blog/agent-swarm.html)
- [Manus: Introducing Wide Research](https://manus.im/blog/introducing-wide-research)
- [More Agents Is All You Need (2024, arXiv 2402.05120)](https://arxiv.org/abs/2402.05120)
