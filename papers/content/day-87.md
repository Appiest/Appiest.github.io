---
day: 87
title: "Agentic Behavioral Perception with SubtleLens: Evolving Harnesses for Nonverbal Shifts in Dyadic Interaction"
short_title: "SubtleLens (teaching AI to notice the half-second smile)"
authors: "Junjie Chen, Yanbin Hao, Pengyu Liu, Meng Wang (Hefei University of Technology)"
year: 2026
link: "https://arxiv.org/abs/2612.29005"
track: "Frontier"
section: "Frontier"
tldr: "AI agents watching two people talk miss most of the small reactions humans notice, but a short written guide plus a few small detector programs, developed on one model and then frozen, makes very different models noticeably better at it, though still far from reliable."
---

# Day 87: Agentic Behavioral Perception with SubtleLens: Evolving Harnesses for Nonverbal Shifts in Dyadic Interaction

Junjie Chen, Yanbin Hao, Pengyu Liu and Meng Wang, Hefei University of Technology. Posted to arXiv on December 17, 2026, and in the top 10 on Hugging Face Daily Papers on December 18. It is a preprint, so it has not been peer reviewed. [Read the paper](https://arxiv.org/abs/2612.29005). Track: Frontier.

**How I read it.** I could not open the paper itself today, because my reading tool had hit its limit for arXiv. This brief is built from the authors' own detailed summary on GitHub, plus two outside summaries. The numbers come from those. I could not see the paper's exact wording, its full methods, or the text of the guidelines it describes. The analogies, worked examples and any sum marked "my arithmetic" are mine.

## TL;DR

Today's AI agents are bad at noticing small human reactions in a conversation, and giving them more sensor data does not fix it. Teaching them *how to look*, with a short guide and a few small tools, helps a lot, and the lesson carries over to AI models that never took part in developing it. They still miss most of what people see.

## What it builds on

- **The Transformer (Day 9)** and **GPT-3 (Day 11)**: the language models that do the reasoning here.
- **CLIP (Day 15)**: connecting pictures with words, the ancestor of models that can describe a video frame.
- **ReAct (Day 18)**: the think, act, look loop. Here the "acts" are things like "show me that moment again."
- **Whisper (Day 19)**: turning speech into text. This paper is about everything a transcript leaves out.

## The world before this paper

For decades, software that "reads emotions" mostly worked like a sorting machine: feed in a short clip of a face, get back a label such as *happy* or *sad*. Real conversations do not work that way. A smile can mean delight, politeness or discomfort, and which one depends on what was just said and how that person normally behaves. Someone also has to know *which* few seconds are worth looking at. Newer AI agents can watch whole videos and reason about them, but a fixed prompt like "describe any notable reactions" still misses brief, quiet changes. So the problem had two unsolved halves: finding the moment, and understanding it.

## Core ideas

### 1. Treat it as an investigation, not a sorting job

**What it is.** The authors define the target as a **nonverbal shift**: a brief change in how someone looks or sounds, measured against *that person's own normal behavior*. Their normal behavior is called the **baseline**. In the test data, a typical shift lasts about 4 seconds, and about a quarter happen while the person is silently listening.

**How it works, step by step.** They split the job into two tasks.

1. **Discovery**: watch the whole conversation with no hints. Find the moments when someone shifted, and rank them by importance.
2. **Attribution**: here is a specific moment. Explain three separate things: what was *visible*, what the person was probably *feeling or thinking*, and *why*, given what the other person just said or did.

**The paper's example.** A speaker mentions that three relatives share a two-bedroom flat. The listener says nothing, but chuckles, twists their mouth slightly and tilts their head about 10 degrees. A basic smile detector shoots up to its maximum. The people who labeled the moment saw quiet awkwardness behind the smile.

**Analogy.** An old emotion classifier is like judging a film from one still frame. This is like an editor reviewing the whole scene, finding the reaction shot, and explaining why it lands.

### 2. More signals do not help if you do not know how to look

**What it is.** The team built **DyadKit**, a toolkit that lines up two cameras, one on each person, and turns the conversation into searchable data. ("Dyad" just means a pair of people.) An agent can ask it for the transcript, whose turn it is, tone of voice, face and gaze, body movement, or the motion in the picture.

You would expect more data to mean better answers. It did not.

**What they found.**

- Opening up all six groups of signals did not improve explanations. The average score went from 20.3% to 18.3%, a drop small enough to be chance.
- Movement data alone, with no actual images, kept 84% to 90% of the ability to find *when* something happened. But it earned only about half as much credit for explaining *what it meant*.

So motion is good at saying "look here." You still need the picture and the context to say "this is what it was."

**Analogy.** Hand a first-time visitor the mixing desk at a concert. They have every channel available and no idea which one matters. A sound engineer with two good habits will do better than a beginner with a hundred dials.

### 3. Improve the instructions around the model, not the model

**What it is.** The authors never retrain the AI. They improve only its **harness**, meaning everything wrapped around a model: its written instructions, its tools and its working routine. **SubtleLens** is their controlled setup for doing this.

**How it works, step by step.**

1. Start with a bare harness and one model, GPT-6 Luna.
2. An automated "editor" studies 42 practice conversations in detail and proposes changes: a clearer written guideline, or a small Python program that flags suspicious moments.
3. Each proposal is tested on 17 *different* conversations. The editor sees only the overall score, never the individual answers, so it cannot quietly memorize them.
4. A proposal is accepted only if it helps without making the other task worse.
5. Repeat for 10 rounds. Of 30 proposals, **28 were rejected and only 2 were kept**.
6. Freeze the result and test it on 103 conversations nobody has touched.

**What each half does.** The written guidelines mostly improve *understanding*. The detector programs mostly improve *finding*. You need both: on one model, pairing the tools with the guidelines raised discovery by 21.1 percentage points.

**Why the strict gate matters.** When you keep tweaking something against the same examples, you tend to get better at *those examples* rather than at the job. This is called **overfitting**. Rejecting 28 of 30 ideas is what it looks like to take that seriously.

**Analogy.** Think of a script supervisor's handbook. You do not give the supervisor a new brain. You give them a page of good habits ("compare to how this person sat a minute ago") and a stopwatch. And you print a new page only if it helped on a set where nobody had rehearsed.

### 4. The lesson transfers to other models

**What it is.** The finished harness was developed only on GPT-6 Luna. The authors then handed it, unchanged, to three models from other companies. Using something on a new case with no extra training is called **zero-shot transfer**.

**Why it is interesting.** If the harness were just a bag of tricks for one model's quirks, it should have failed elsewhere. Instead all three improved. That suggests it captured something general about *how to watch people*, not something about GPT-6 Luna.

**Analogy.** A good recipe works in someone else's kitchen. A bad one only works with your oven.

## Walkthrough: how one guess gets scored

This example is mine, using the paper's scoring rule.

1. A person labels a shift from 0:10 to 0:14.
2. The agent says it happened from 0:11 to 0:16.
3. The two overlap for 3 seconds (0:11 to 0:14). Together they cover 6 seconds (0:10 to 0:16).
4. Overlap divided by total is 3 / 6 = 0.5. The passing mark is 0.3, so this counts as **found**.
5. In the main test, the agent may make up to six guesses per minute.

Now scale it up (my arithmetic). The test set has 192 labeled shifts across about 300 minutes. Six guesses a minute allows up to about 1,800 guesses. The best result, 38%, means finding about 73 of the 192. That is real progress, and it is also a lot of guesses for 73 hits.

## What they showed

They tested on recordings from Meta's Seamless Interaction dataset, using 103 unseen conversations. Each cell shows the bare harness, then the improved one.

| Model | Shifts found | Explained correctly | Matches the person's own account |
| --- | --- | --- | --- |
| GPT-6 Luna (developed on this) | 11.5% to 38.0% | 14.6% to 34.9% | 8.5% to 22.1% |
| Claude Haiku 5.5 | 12.0% to 26.6% | 10.4% to 33.9% | 8.3% to 18.8% |
| GLM-5.3 Flash | 19.8% to 38.0% | 28.8% to 41.3% | 18.9% to 27.9% |
| DeepSeek-V4.1 Flash | 13.5% to 24.5% | 26.4% to 32.1% | 16.7% to 23.2% |

**The last column is the clever one.** The dataset includes private notes from the participants about what they were actually feeling. Those notes were hidden during development. Improvement there is evidence that the system got closer to the truth, not just to an outside observer's opinion.

**The surprise: AIs agree with each other, not with us.** Without guidance, different models picked the same moments as *each other* 2.9 to 4.2 times more often than they matched humans. This is a useful warning. If three AI models agree about what someone felt, that may be a shared blind spot, not proof.

**Was the scoring fair?** Three other AI models judged the written explanations. People then checked 160 cases without knowing which system wrote them, and agreed with the AI judges 88.5% of the time.

## Limitations

- **It still misses most things.** Even with six guesses per minute, 62% to 76% of shifts are never found.
- **It is poor at knowing what matters.** When it is allowed only about two guesses per minute, 42% to 49% of the moments it *did* locate rank too low to make the list.
- **Seeing is not understanding.** For 28% to 30% of shifts, it found the visible cue and still got the feeling or the reason wrong.
- **Small, narrow test.** One dataset, English only, recorded rather than live. The practice score that decided what to keep rested on just 24 shifts.
- **The gains are uneven.** On GPT-6 Luna, an earlier version of the harness matched people's own accounts slightly better than the final one (24.2% against 22.1%).
- **It can cost more.** Two models used fewer tokens (the word-pieces you pay for) with the new harness. GPT-6 Luna used about 2.5 times as many and Claude Haiku about 3.9 times.
- **The authors draw a hard line.** They say the results do not support using this for hiring, lie detection, or watching people without consent. Outward movement does not settle what someone privately feels.

## Where this is today

### How it IS used

The paper is three days old. I found no product built on it, and its GitHub page still says "Code Coming Soon." The broader idea, AI that reads reactions in context, is already being sold. These are parallel efforts, not descendants.

- **Tavus Raven-1** (February 2026) gives live video AI characters a sense of tone, expression, posture and gaze. Like this paper, it writes plain-language descriptions, such as "The user appears disengaged," instead of picking from a short list of emotions. The company says its audio descriptions arrive in under 100 milliseconds. That is its own claim.
- **Nonverbia** analyzes recorded sales calls for eye contact, expressions and gestures, and links each finding to a clip. It is small: the Capterra page I saw had one review.
- **Meta's Seamless Interaction dataset**, used for the tests here, has over 4,000 hours of face-to-face conversation from more than 4,000 people. Meta built it to do the reverse job: teaching avatars to *produce* natural listening and gestures.

### How it ISN'T used

- **Emotion labels from a face alone have been retreating for years.** HireVue stopped using facial analysis on job candidates in January 2021. In June 2022 Microsoft announced it was retiring tools that guessed emotion from faces, citing privacy, possible discrimination and no clear agreement on how to define emotions.
- **Some uses are now illegal.** Since February 2, 2025, the EU has banned AI that infers emotions from biometric data in workplaces and schools, except for medical or safety reasons. Hiring counts as the workplace. A company reading its *customers* is outside that ban, but it is still treated as high-risk.
- **What replaced it** is closer to this paper: describe what is visible, compare it to the person's normal behavior, and use the conversation as context. That is better science. It does not remove the privacy problem.

### Lineage

Sort a face into one of a few emotions -> describe tone and expression in plain language -> SubtleLens (investigate a whole conversation against each person's baseline) -> what you can use today: tools like Raven-1, which share the approach but not this code.

## Why it matters for Brendan

**Amelia.** This is a direct match, in three ways.

- **The baseline is the product.** A shift only means something compared with how *that person* usually acts. Amelia already aims to know who is speaking and remember them individually. In principle, that is exactly what a per-person baseline needs, and a tool that meets everyone fresh each time cannot have it. The paper only uses baselines from within one conversation, so building them across many is open territory.
- **Store what was seen, not what was felt.** Save "paused, then laughed quietly when the move came up," not "was uncomfortable." With the best explanation score at about 41%, a stored emotion would often be wrong, and a memory system would keep repeating it.
- **Consent covers both people.** The person being read is often not the one who installed the app. The authors call unconsented monitoring unsupported, and you could make that a design rule.

**Your filmmaking.** The discovery task is close to an editor's job: scan a long two-person scene and find the reaction shots. A tool that says "here are 15 listener moments worth checking" would be useful even when many are wrong, because you are there to judge, and the people on camera agreed to be filmed. That is a much better fit for a system this imperfect than anything that makes decisions about people.

## Key terms

- **Nonverbal shift**: a brief change in how someone looks or sounds, compared with their own normal behavior.
- **Baseline**: how a particular person usually behaves, used as the point of comparison.
- **Harness**: the instructions, tools and routines wrapped around an AI model, separate from the model itself.
- **Attribution**: explaining a moment by separating what was visible, what it likely meant, and what caused it.
- **Overfitting**: getting better at the practice examples without getting better at the real job.
- **Zero-shot transfer**: using something on a new model or task with no extra training or adjustment.

## If you only have 10 more minutes

Since I could not open the paper, I cannot give you exact section numbers. Start with the **GitHub page**, which explains the five findings with figures and takes a few minutes. Then, in the paper, look for **how candidate edits were accepted or rejected**, which is a pattern you could copy for any AI product, and the **closing discussion of limits and ethics**. Skip the details of signal extraction and the statistics, unless you plan to build this.

## One question to think about

A close friend notices when your smile is not quite real, and you value them for it. If an app on that friend's phone noticed instead, and told them, would that feel like care or surveillance? What exactly changed?

## Sources

- [SubtleLens paper (arXiv abstract page)](https://arxiv.org/abs/2612.29005) (the paper; I could not load it today)
- [The authors' GitHub page](https://github.com/CoderChen01/agentic-behavioral-perception) (main source for the results)
- [AGI Hunt: detailed summary of the paper](https://agihunt.info/en/papers/2612.29005)
- [ArxivLens: paper overview](https://arxivlens.com/paperview/details/agentic-behavioral-perception-with-subtlelens-evolving-harnesses-for-nonverbal-shifts-in-dyadic-interaction-44f18487995a9acd) (AI-generated)
- [Trendoday: Hugging Face Daily Papers for December 18, 2026](https://trendoday.com/hugging-face/papers/2026/12/18)
- [Meta: Seamless Interaction dataset](https://ai.meta.com/research/seamless-interaction/)
- [Tavus: Raven-1 announcement](https://www.tavus.io/blog/raven-1-bringing-emotional-intelligence-to-artificial-intelligence)
- [Capterra: Nonverbia](https://www.capterra.com/p/10032445/Nonverbia/)
- [EPIC: HireVue halts facial analysis](https://epic.org/?p=19432)
- [Engadget: Microsoft retires emotion detection](https://www.engadget.com/microsoft-retires-facial-recognition-ai-emotion-detection-183010078.html)
- [EU AI Act guide: prohibited AI practices](https://artificialintelligenceact.eu/prohibited-ai-practices/)
