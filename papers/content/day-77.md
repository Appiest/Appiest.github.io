---
day: 77
title: "Speak Early, Commit Late: An Anchor-Producer Architecture for Thinking While Speaking in a Full-Duplex Voice Model"
short_title: "Speak Early, Commit Late (a voice AI that starts talking in a second but waits to say the answer until it has actually worked it out)"
authors: "Jie Jin, Ziyin Ma, Min Yin, Jinyu Chen, Haigang Song, Zhaoyi Zhang, Shude Yang, Yu Yao"
year: 2026
link: "https://arxiv.org/abs/2612.12517"
track: "Frontier"
section: "Frontier"
tldr: "Like a TV news anchor with a producer in their earpiece, one voice model speaks within about a second while a hidden copy of itself reasons in the background, and a simple rule (never say a verdict or a number until the reasoning backs it) lets it match the accuracy of thinking silently for five seconds first."
---

# Day 77: Speak Early, Commit Late: An Anchor-Producer Architecture for Thinking While Speaking in a Full-Duplex Voice Model

Jie Jin, Ziyin Ma, Min Yin and 5 others, from the startup Adventists AI with Zhejiang University, the University of Virginia and the University of Sydney. Posted to arXiv on December 8, 2026, as the technical report for their open model Sophon-Realtime v2. [Read the paper](https://arxiv.org/abs/2612.12517). Track: Frontier.

A note on this brief: I read the full HTML version of the paper. The analogies and the worked example are mine.

## TL;DR

Voice AIs face a painful choice between answering fast and answering right; this paper shows you can have both by letting the AI start talking immediately while it reasons in the background, as long as it follows one rule: don't state the answer until the reasoning has actually arrived.

## What it builds on

- **Transformer (Day 9) and GPT-3 (Day 11)**: the model underneath is a 27-billion-parameter language model, a direct descendant.
- **Chain-of-thought (Day 17)**: the "producer" is just chain-of-thought reasoning, written privately and never spoken aloud.
- **ReAct (Day 18)**: the idea that a model can interleave thinking with doing. Here the "doing" is talking.
- **Whisper (Day 19)**: used to transcribe the AI's spoken answers so they can be graded.
- Recent frontier days on voice: **Full-duplex on a budget (Day 50)** and **Duopra (Day 68)** taught voice AIs to listen and act while talking. This paper tackles the next problem: thinking while talking.

## The world before this paper

In conversation, people expect a reply within about a second. Silence longer than that feels broken. But the best way to make a language model accurate on hard questions is to let it think first (chain-of-thought), which takes several seconds. So voice AI builders were stuck. Answer immediately and get it wrong more often: on a spoken reasoning test called Big Bench Audio, this paper's own model scores just 52.7% when it answers directly. Or think silently first and get it right (98.1%), but make the user wait 5.6 seconds in dead air. Products papered over this with filler like "let me check that," but nobody had carefully studied the real danger of talking while thinking: blurting out the wrong answer and then having to take it back, which is much worse out loud than in text, because you can't un-say something.

## Core ideas

### 1. The anchor and the producer: one model, two jobs at once

The paper borrows from live TV news. The **anchor** is on camera, keeping the broadcast flowing. In their earpiece, an **executive producer** is checking facts and feeding them the real information. The anchor never reads out a figure until the producer has confirmed it.

Here, both roles are played by the **same model** running two streams at once:

- The **producer** (the paper calls it the EP) writes private step-by-step reasoning, which the user never hears. It gets a budget of about 1,600 tokens (a **token** is a chunk of text, roughly three quarters of a word).
- The **anchor** writes what is actually spoken, one **clause** (a short phrase or sentence) at a time. Before each new clause, it looks at whatever reasoning the producer has written so far, plus what it has already said.

A third job, the **turn judge**, decides when you've finished talking. It sorts your audio so far into four buckets: finished, still talking, just saying "mm-hm" (a **back-channel**), or hesitating.

The model is called DuplexJev-27B. It hears your audio directly, with no separate speech-to-text step, and a separate small 2-billion-parameter voice model turns the anchor's text into sound. The whole system is 29 billion parameters and fits on one high-end GPU. **Full-duplex**, in the title, means it can listen and speak at the same time, like a phone call rather than a walkie-talkie.

Analogy: a good dinner-party guest asked a tough question. They say "ooh, good question, so the thing about that is..." and frame the problem out loud while their brain is still working, and only state the conclusion once they have it.

### 2. The commitment rule: speak early, commit late

This is the heart of the paper. Simply letting the anchor talk while the producer thinks works badly. Without a rule, the anchor tends to guess the answer before the reasoning arrives. In their test, that version scored 83.1% and had to retract (take back) an answer 11.6% of the time.

So the authors add a **commitment policy**. Some kinds of clause are "load-bearing": a bare verdict ("yes," "no"), a validity verdict ("that argument holds"), or a number. If the reasoning isn't finished, any clause like that is **held back**. Instead the anchor can:

1. Say up to two **time-buying phrases** ("let me walk through this," restating the question, setting up the steps).
2. Wait up to 3 seconds, then rewrite the clause with whatever reasoning has arrived.
3. At the very end of a reply, wait up to 8 seconds for the producer to finish.

When the producer runs out of budget, it is told to commit to its best answer, so the anchor is never stuck forever.

Analogy: a lawyer in court can talk freely about the facts of the case, but doesn't say "my client is not guilty of this specific charge" until they've checked the file.

### 3. Pacing: don't let the mouth outrun the brain

A subtle problem: the anchor writes text much faster than the voice can speak it. If it writes too far ahead, it "spends" all its filler before the reasoning is done, and it also steals computer time from the producer, who shares the same GPU.

The fix is **pacing**. The anchor only writes the next clause when less than 1.2 seconds of speech is queued up. The key lesson: that 1.2 seconds must count text that has been written but not yet spoken, not just audio already generated. Counting only audio did nothing; counting unspoken text improved accuracy and got to the answer about 2 seconds sooner.

A related engineering lesson they share: if the voice engine is left waiting for text, it tends to cut off the last sentence. So during a deliberate wait, the system must either close the speech stream cleanly or fill it with speech. Leaving it open dropped accuracy from about 97% to 83.5%.

### 4. Training each role to do its job

**Training the anchor.** The authors recorded the producer's reasoning and replayed it at a realistic speed (35 to 51 tokens per second) against a simulated clock. At each clause, a teacher model saw only the reasoning that had "arrived" so far and had to write a clause that didn't jump ahead to the answer. They deliberately included messy cases: reasoning that arrives late, never arrives, is irrelevant, or contradicts itself. Any training example where the anchor stated a wrong or premature answer was thrown out. One interesting lesson: training examples where the final answer contradicts the reasoning teach the anchor to ignore the producer entirely.

**Training the producer to be brief.** Shorter reasoning means the answer arrives sooner. So they used **reinforcement learning**, learning by reward: generate eight reasoning attempts per question, reward the ones that reach the right answer within 400 tokens, and reward shorter ones more. Two rounds cut median reasoning from 313 tokens to 214. A third round started hurting accuracy, so they stopped.

### Worked example: a tricky question by voice

You ask: "If I have three apples, eat one, and then buy twice as many as I have left, how many do I have?"

1. **0.0 seconds.** You stop talking. After 0.2 seconds of quiet, the producer starts reasoning, even before the turn judge is sure you're done. (If you keep talking, that reasoning is just thrown away.)
2. **About 1.2 seconds.** The turn judge decides you're finished. The anchor speaks its first clause, with no reasoning yet: "Okay, so you start with three and eat one."
3. **About 2 seconds.** The producer has written "3 minus 1 is 2. Twice 2 is 4." The anchor's next clause: "That leaves you with two, and you buy twice that, so four more." Safe, because the reasoning backs it.
4. **About 3 seconds.** The anchor wants to say the final number. The producer hasn't yet written "2 plus 4 is 6." The commitment rule holds the number. The anchor says a time-buying phrase: "And then we add those together..."
5. **About 3.5 seconds.** The producer finishes. The anchor says: "So you have six apples."

The user heard a voice within about a second, heard the working, and never heard a wrong number.

## What they showed

**The main comparison** used Big Bench Audio, 1,000 spoken logic and reasoning questions, with every system using the exact same model weights:

| How the model answers | Accuracy | Wrong answer later retracted | Time to first sound |
|---|---|---|---|
| Answer directly | 52.7% | 2.5% | 0.93 s |
| Think silently first | 98.1% | 0.2% | 5.58 s |
| Think while speaking, no rule | 83.1% | 11.6% | 0.88 s |
| ...plus holding the conclusion | 94.7% | 5.7% | 1.19 s |
| Full system | 97.6% | 2.2% | 1.22 s |

The headline: the full system is statistically tied with thinking silently first (a 0.5-point difference that's within noise), but the user hears a reply at 1.2 seconds instead of 5.6. Against answering directly, it gains about 45 points. The commitment rule alone was worth about 14.5 points for just 0.3 seconds of extra delay.

**Against commercial systems.** On the public Artificial Analysis leaderboard for spoken reasoning, using the authors' own measurements, the released open model scored 97.1%. That's above OpenAI's GPT-Realtime-2 (96.6%) and Google's Gemini 3.8 Live (91.7%), and below the top entries, which reach 99%+. Note that the median time until the full answer is actually spoken is 12.3 seconds: the user hears something fast, but the payoff still takes a while.

**Turn-taking still works.** On a full-duplex benchmark it almost never jumped in when the user just said "mm-hm" (0%) or paused (3.2%).

**What surprised me:** the gap between "no rule" (83%) and "full system" (98%) is almost entirely about not committing too early. The thinking was fine; the mouth was the problem.

## Limitations

- **Only tested on quiz-style questions.** Every gain is on public English benchmarks with a clear right answer. Whether this helps when the answer is a name, an action or a recommendation ("you should list at $850k") is untested.
- **The rule only knows some words.** It catches verdict words and numbers in English and Chinese. It doesn't hold back names or other entities, which is exactly what a real-world assistant often says.
- **It hurts instruction following.** On a test of following formatting instructions (IFEval), the system dropped about 17 points. Talking-while-thinking seems to make the model sloppier about constraints like "answer in one sentence."
- **No human listening study.** Nobody checked whether people actually prefer hearing an AI "think out loud" over a short silence. Some people might find it rambling.
- **It slows down with many users.** The producer's thinking speed fell from 49 tokens per second with one active conversation to 17 with thirty-two, because everyone shares the GPU.
- **Grading used other AIs.** Answers were transcribed by Whisper and judged by GPT-4.1, and the authors didn't measure how often those graders were wrong.
- **Self-reported leaderboard numbers.** The comparison to GPT-Realtime-2 and Gemini uses the authors' own measurement on the public benchmark.

## Where this is today

### How it IS used

- **Released as open source.** The full Sophon-Realtime v2 model, weights, code and evaluation scripts are on GitHub and Hugging Face under the Apache-2.0 license, which allows commercial use. The earlier v1 is already packaged as a pip install with an OpenAI-compatible API.
- **Big labs ship a simpler cousin.** OpenAI's GPT-Realtime-2 (May 2026) lets developers pick a reasoning effort level from minimal to xhigh, and uses **preambles**, short spoken phrases like "let me check that," so the user knows it's working. That is the time-buying half of this paper, without the published, measured commitment rule.
- **Spoken reasoning is now a public scoreboard.** Artificial Analysis ranks speech-to-speech models on Big Bench Audio, the same test used here. As of December 2026, the top systems (from Ant Group, StepFun, Phonic and Alibaba) score above 99%, but their time to first audio ranges from about 0.6 seconds to nearly 9 seconds, which is exactly the trade-off this paper attacks. The leaderboard doesn't say how those systems handle reasoning internally.
- **A related research line.** A University of Washington paper (ConvFill, first posted in late 2025) splits the job across two different models: a small "Talker" that speaks with contextual filler and a big "Reasoner" that feeds it snippets. This paper's twist is using one model for both roles, and studying when it's safe to commit.

### How it ISN'T used

- **Think-first voice modes** (where the AI goes quiet for several seconds) are what this replaces. They're accurate but feel broken in conversation.
- **Canned filler** ("hmm, one moment") is the common product workaround. It buys time but says nothing useful and doesn't stop the AI from guessing early once it starts talking.
- I found no public evidence of a major commercial product using this exact anchor-producer design with a measured commitment rule. The model is days old.

### Lineage

Chain-of-thought (think before answering) -> reasoning models that think silently for seconds -> voice AIs forced to choose between fast and right -> spoken preambles to fill the gap -> Speak Early, Commit Late: talk immediately, reason in parallel, hold the verdict -> what open voice agents can now download and build on.

## Why it matters for Brendan

**Unstall.** This is close to the exact problem a voice chief of staff faces. A real estate agent asks, "Can my buyer afford the Elm Street place if rates go up half a point?" A good answer takes real work, but driving between showings, the agent won't tolerate five seconds of silence. The anchor-producer pattern lets Unstall start framing the answer instantly ("okay, so at their current pre-approval...") while the math runs. More important is the commitment rule: decide which kinds of statement are load-bearing for your users (prices, dates, "yes, the seller accepted") and never let the voice say them until the backend has confirmed them. Note the paper's own limitation: its rule only catches numbers and yes/no verdicts, and Unstall would need to add names, addresses and actions.

**Arbor.** The same principle applies to agents in a marketplace: an agent can signal interest and negotiate framing early, but should never commit a binding bid until its reasoning (or its user's permission) has actually arrived. "Speak early, commit late" is a decent design rule for any agent whose words have consequences.

## Key terms

- **Full-duplex**: an AI that can listen and speak at the same time, like a phone call, rather than taking strict turns like a walkie-talkie.
- **Anchor**: the part of the model that produces what the user hears, one clause at a time.
- **Executive producer (EP)**: the same model running a hidden stream of step-by-step reasoning that feeds the anchor.
- **Commitment policy**: the rule that verdicts and numbers can't be spoken until the reasoning supports them.
- **Retraction**: when a voice AI says an answer and then has to take it back. Far more damaging spoken than written.
- **Big Bench Audio**: a public test of 1,000 spoken logic and reasoning questions, used to compare voice AIs.

## If you only have 10 more minutes

Read the introduction (the TV news analogy is set up clearly there) and then the controlled comparison table and its discussion, which shows how much each piece adds. Then skim the "engineering lessons" section, which is unusually practical and reads like advice to anyone building a voice product. Skip the detailed training-stage descriptions and the fine-tuning appendix unless you plan to train the model yourself.

## One question to think about

The paper holds back numbers and verdicts but lets the AI talk freely about the setup. For a voice assistant your users trust, what counts as "load-bearing"? Is "I think the seller will accept" a verdict that should wait, or harmless framing? And should the AI ever tell the user, in the moment, "I'm still working that out"?

## Sources

- [Speak Early, Commit Late (arXiv 2612.12517)](https://arxiv.org/abs/2612.12517)
- [Full paper, HTML version](https://arxiv.org/html/2612.12517)
- [Sophon-Realtime on GitHub (Adventists AI)](https://github.com/adventists-ai/sophon-realtime)
- [OpenAI: Advancing voice intelligence with new models in the API (GPT-Realtime-2)](https://openai.com/index/advancing-voice-intelligence-with-new-models-in-the-api/)
- [Artificial Analysis: Speech to Speech leaderboard](https://artificialanalysis.ai/speech-to-speech)
- [Thinking While Speaking: ConvFill (arXiv 2511.07397)](https://arxiv.org/pdf/2511.07397)
- [Hugging Face Daily Papers via Trendoday, December 9, 2026](https://trendoday.com/hugging-face/papers/2026/12/09)
