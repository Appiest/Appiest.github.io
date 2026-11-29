---
day: 66
title: "Speak When You See It: Proactive Task Assistants Should Wait for Evidence, Not the Clock"
short_title: "Speak When You See It (an AI cooking coach that waits for proof, not the timer)"
authors: "Bohe Chen (Beijing University of Posts and Telecommunications; Queen Mary University of London)"
year: 2026
link: "https://arxiv.org/abs/2611.30895"
track: "Frontier"
section: "Frontier"
tldr: "A simple timer that never looks at the camera beats every published AI on a leading benchmark for smart-glasses cooking coaches, so the author draws a \"video-blind frontier\" to expose the trick and trains a small 2B model on matched pairs (same kitchen, same clock, different evidence) until it genuinely watches the video, doubling on-time step confirmations versus a published model built on the same backbone."
---

# Day 66: Speak When You See It: Proactive Task Assistants Should Wait for Evidence, Not the Clock

Bohe Chen, Beijing University of Posts and Telecommunications and Queen Mary University of London. Posted to arXiv November 23, 2026 (a single-author paper, 31 pages). [Read the paper](https://arxiv.org/abs/2611.30895). Track: Frontier.

A note on how this brief was made: I read the paper's full text, including the method, both main tables, the "does the model wait for evidence?" tests, and the limitations. The code and model weights are promised but not yet released.

## TL;DR

An AI coach watching you cook through smart glasses has to decide, every few seconds, "is this step done?" and "did something go wrong?", and this paper shows that today's benchmarks for that job can be beaten by a stopwatch that never looks at the video, then fixes it by training the model on pairs of moments that share the same kitchen and the same elapsed time but differ in what the camera shows, so the only way to answer correctly is to actually look.

## What it builds on

From the foundations track: **Transformers (Day 9)** are the engine inside every model here. **CLIP (Day 15)** started the line of vision-language models that read images and text together, which is what these coaches are. **InstructGPT (Day 16)** made "fine-tune a model on the exact questions you want answered" the standard recipe, and this paper is a careful version of that.

From the frontier track: **StreamVibe (Day 33)** and **NightWatch (Day 63)** were about proactive agents that watch a stream and decide when to step in. **Full-duplex voice (Day 50)** and **Duo (Day 52)** were about when a voice AI should talk. **The Memory Trap (Day 47)** warned that agents learn shortcuts from benign patterns; this paper catches a benchmark rewarding exactly such a shortcut.

## The world before this paper

The dream is an assistant in your glasses that coaches you through a recipe, an IKEA build or a repair: it says "nice, next step" when you finish, and "wait, that's salt, not sugar" when you slip. Researchers built benchmarks for this using real head-camera cooking videos. The two used here are **QICD** (Qualcomm Interactive Cooking Dataset, from Qualcomm AI Research, built on the CaptainCook4D recordings) and **Ego-MC-Bench** (also from Qualcomm, accepted at NeurIPS 2026, with a human coach giving live feedback). The best published model on Ego-MC-Bench was trained on about 25,000 synthetic "what if they'd made a mistake" video examples using eight H100 GPUs. Yet scores were low across the board, and nobody had checked a basic question: how much of a good score actually comes from watching the video? Timing matters a lot in this job. Speak too early and you send someone to the next step before they're ready; raise a false alarm and you interrupt work that was going fine, and people start ignoring the assistant (a well-known effect in alarm research the paper cites).

## Core ideas

**Some terms first.**

- **Vision-language model (VLM)**: an AI that takes images or video frames plus text and answers in text. Here: "Is the step complete?" given the frames so far.
- **Egocentric video**: video shot from the wearer's point of view, like from a head camera or smart glasses.
- **Check**: one question the benchmark asks the model. Every 5 seconds, the model gets all frames since the current step began and is asked if the step is complete and, if not, whether a mistake has happened.
- **Completion accuracy (IC-Acc)**: the share of mistake-free steps the model confirms as done within 15 seconds of when the step really ended. Any false alarm during that step voids it.
- **Mistake F1**: a single score (0 to 1) combining how many real mistakes the model flagged and how many of its alarms were real, again within a 15-second window.
- **Zero-shot**: using a model as-is, with no training for this task.

### 1. The stopwatch that beats every AI

**What it is.** A rule that never looks at a single frame: 25 seconds into every step, say "mistake!"; at 30 seconds, say "done." On Ego-MC-Bench this rule gets a mistake F1 of **0.373**. The best published AI result was **0.27**.

**Why a dumb rule wins.** Not because elapsed time predicts any single check (it barely does; its accuracy at ranking checks is about 0.52, where 0.50 is a coin flip). It wins because of how the scoring works, step by step:

1. **Only the first answer matters.** A step ends at the first "done," and it counts if it lands within 15 seconds of the real end. So a rule doesn't have to be right at every check, only to pick roughly the right moment to speak first.
2. **Labels sit where a clock can find them.** In QICD, 91% of the mistake feedback is marked exactly at the end of a step. A clock that fires near typical step lengths lands in those windows a lot.
3. **Recipes repeat.** In QICD the same instructions appear in training and testing, so a model can learn "whisking usually takes about 40 seconds" and just wait that long.

**Why real models do worse than the clock.** They panic early. The protocol asks every 5 seconds, and one false alarm voids a step. In 83% of the steps where zero-shot Qwen3-VL-2B raised a false alarm, it did so at the very first check. Both it and the giant Qwen3.8-Max lost more than half of the mistake-free steps to false alarms. Models fine-tuned the plain way had the opposite problem: they said "done" before steps had ended.

**Analogy.** A driving examiner who passes anyone who signals at roughly the right second, whether or not there's a turn. If you train student drivers against that examiner, you'll get great scores and bad drivers.

### 2. The video-blind frontier: a fair "no peeking" baseline

**What it is.** Instead of one stopwatch, the author builds the best possible set of policies that are not allowed to see the video, and draws the line they make on a chart. Any AI below that line has not proven it watches anything.

**How it works, step by step.**

1. Two scores trade off against each other: completion accuracy (left to right) and mistake F1 (bottom to top). Never raising alarms protects completion accuracy but scores zero on mistakes; alarming often does the reverse. So you can't judge a model by one number.
2. Build many "blind" policies that may use only the elapsed time, the step number, the instruction text and statistics from the training data. Three families: fixed delays ("confirm at A seconds, alarm at B"); confirm at a multiple of how long this instruction usually takes; alarm only on instructions that often go wrong. Plus a learned blind model (gradient-boosted trees) that predicts each step's duration and mistake chance from the text.
3. To be generous to the blind side, tune all of them on the test set itself.
4. Plot every policy's (completion accuracy, mistake F1) point and draw the upper boundary around them. That boundary is the **video-blind frontier**. A model's **margin** is how far above (positive) or below (negative) the frontier it sits.

**What it found.** Every one of the 18 published per-step results on Ego-MC-Bench sits inside the frontier. So do all twelve zero-shot models the author ran on QICD, from 2B-parameter models up to Qwen3.8-Max. Bigger was not reliably better, and most small models never raised an alarm at all. Only Qwen3.8-Max crossed the line, on one benchmark, by a hair (+0.025). The same pattern held on a third benchmark, GuideMe, where never speaking at all matched or beat 11 of 13 published results.

**Analogy.** Before praising a psychic's hit rate, you measure what a good guesser with the same background facts would get. The frontier is the good guesser.

### 3. Evidence-Contrastive Training (ECT): same kitchen, same clock, different truth

**What it is.** A simple fine-tuning recipe that makes it impossible for the model to answer correctly from the clock alone.

**How it works, step by step.**

1. **Train on the exact questions the benchmark asks.** Each training example, called a **situation**, is one check: the frames since the step began, the official prompt and the right answer. "YES" examples come from moments right at a step's end (and 5 seconds later) and right at an annotated mistake (and 5 and 10 seconds later). Checks where nothing should be said are "NO."
2. **Pair each YES with a matched NO.** For a YES at, say, 20.5 seconds into a step, find another step from the **same recording** also checked at **20.5 seconds** where the answer is NO. Same person, same kitchen, same camera, same clock reading, same number of frames. The only thing that differs is what's happening on screen (and the instruction).
3. **Two kinds of matched NOs.** A **"not done" negative** pairs a finished step with a step that still has at least 20 seconds to go; it teaches the model not to confirm early. A **"clean" negative** pairs a mistake moment with a mistake-free step that still has at least 15 seconds to go; it teaches the model not to cry wolf. They found 4,068 "not done" partners for 4,563 completion moments, and 1,159 "clean" partners for 1,938 mistake moments.
4. **Cheap training.** Fine-tune Qwen3-VL-2B (a small open model from Alibaba) using **LoRA**, a lightweight method that trains a small add-on instead of the whole model, for 2,400 steps on just 209 QICD videos. About 15 GPU-hours on a single A100. No synthetic data, no hand-tuned decision threshold: the model just answers yes or no.

**Worked example (the paper's Figure 1).** One recording, two steps, both checked 20.5 seconds after they began. Step A, "Slice with floss to make one more pinwheel," ended 5 seconds ago; pinwheels are on the plate and the cook is reaching for the tablet. Step B, "Trim the ends of the tortilla roll," has 87 seconds of work left. A clock gives both the same answer. The zero-shot model gets them backwards (0.28 "done" for A, 0.82 for B). ECT gets them right (0.69 for A, 0.20 for B).

**Analogy.** Teaching a new sous-chef to call "plated!" by showing them two cooks at the same minute mark, one finished and one not. They can't learn "call it at four minutes," because both cooks are at four minutes. They have to look at the plate.

### 4. Proving the model really watches

A good score could still be a smarter shortcut, so the author runs four tests.

1. **Time-matched test pairs.** 931 pairs from test videos, same recording and same elapsed time, opposite answers. Any clock-only policy scores exactly 0.50. Knowing how long each instruction usually takes gets 0.65. Zero-shot gets 0.66. ECT gets **0.90 to 0.92** on "is it done?" pairs and 0.75 to 0.77 on mistake pairs.
2. **Video swap.** Replace each test video with a different recording of the same recipe, keeping instructions and timing. A clock-follower wouldn't notice. ECT's completion accuracy falls from 41.2 to 13.4 (by two thirds). Figure 4 shows one step: on the right video it confirms on time; on the wrong video it simply waits, 129 seconds past the end, without raising a false alarm.
3. **Fake timestamps.** Qwen3-VL writes a timestamp between frames. Doubling or halving every stamp leaves ECT essentially unchanged (0.945, 0.942, 0.943), while the model trained without matched pairs drops from 0.971 to about 0.79 on the same test, showing it had been leaning on the stamps.
4. **Black frames.** Trained and tested on black video, ECT says nothing at all. The version without matched pairs still raised 109 false alarms on black screens.

**Where the gain comes from.** Replaying every check showed the matched pairs mostly work by **cutting false alarms**: per check on mistake-free steps, 7.3% for ECT versus 18.3% without the pairs. Fewer false alarms means fewer voided steps, which explains most of the jump in completion accuracy.

## What they showed

| Model | QICD completion | QICD mistake F1 | Ego-MC completion | Ego-MC mistake F1 |
| --- | --- | --- | --- | --- |
| Stopwatch (alarm 25 s, confirm 30 s) | 0.0 | 0.316 | 0.0 | 0.373 |
| Best blind completion rule | 46.6 | 0 | 56.1 | 0 |
| Qwen3-VL-2B zero-shot, with memory prompt | 10.5 | 0.146 | 14.4 | 0.215 |
| Qwen3.8-Max zero-shot | 23.9 | 0.189 | 37.9 | 0.324 |
| Published: same 2B backbone, ~25k synthetic examples | n/a | n/a | 30.4 | 0.16 |
| Published: best Qwen3.5-2B | n/a | n/a | 37.1 | 0.20 |
| ECT, Qwen3-VL-2B (4 seeds) | 40.8 | 0.247 | 59.0 | 0.246 |

**The headline numbers.**

- **ECT beat the frontier on both benchmarks in all four training runs** (seeds). On held-out halves of the test set, it stayed beyond the frontier in 87 to 97% of 500 random splits on QICD and 99 to 100% on Ego-MC-Bench.
- **Transfer without retraining.** ECT never saw Ego-MC-Bench in training, yet it confirmed **59%** of mistake-free steps on time there, versus **30%** for the published model with the same backbone trained on about 25,000 synthetic examples on eight H100s.
- **Versus the same model zero-shot**, completion accuracy went from 10.5 to 40.8 on QICD and from 14.4 to 59.0 on Ego-MC-Bench.
- **Alarms became trustworthier.** On Ego-MC-Bench, 43% of ECT's alarms were real, against 20% zero-shot and 32% for Qwen3.8-Max.
- **Works on other models.** The same recipe moved InternVL3.5-2B and LLaVA-OneVision-7B past the frontier on QICD.

**Why it's convincing.** The blind baselines were tuned on the test set, which tilts the contest against the paper's own method. Results are averaged over four seeds with statistical tests. And the "does it really watch?" tests attack the claim from four directions instead of trusting one score.

## Limitations

- **Only cooking, only two benchmarks**, and Ego-MC-Bench is tested by transfer only.
- **A smarter blind policy narrows the win.** If the blind side may also see how long the earlier steps in the same video took (which the protocol reveals), ECT's QICD margin shrinks to roughly zero (between -0.028 and +0.029). It stays positive on Ego-MC-Bench.
- **Better timing, not better mistake spotting.** ECT catches few mistakes (recall 0.18 on Ego-MC-Bench). In a hand check of 25 of its mistake detections, only 9 named the actual mistake, 3 named it partly, and 13 named a different one. The scoring credits an alarm by its timing, not its content.
- **It still uses typical durations**, like a human coach would. The matched pairs remove the clock, not the "this step usually takes a while" cue.
- **Per-step protocol only.** In the harder streaming setting (no hint of when each step starts), blind rules are weak anyway; ECT's completion beats the published LiveMamba model (16.4 to 22.3 versus 12.6) but its mistake F1 is lower (0.13 to 0.18 versus 0.19).
- **Preprint, single author, code not out yet.**

## Where this is today

### How it IS used

- **The product category is real and shipping.** Meta's Ray-Ban glasses got **Live AI** in December 2024: the glasses see what you see and hold a running conversation, with meal prep as a headline use. Meta said then that it would "eventually" give "useful suggestions before you even ask," which is exactly the proactive decision this paper studies. Meta's site now markets "hands-free cooking with AI glasses" with step-by-step cooking help. At Meta Connect 2026, NYT Cooking was presented as converting its recipes into spoken steps on Meta glasses and visual step cards on Meta Ray-Ban Display, with a hands-free mode due later in fall 2026 (per a secondhand report).
- **Google is entering too.** At Google I/O on May 19, 2026, Google announced Android XR "intelligent eyewear" with Samsung, Qualcomm, Warby Parker and Gentle Monster, with audio glasses launching first "later this fall" and features like "ask about what you see." I found no announced proactive step-tracking feature.
- **The research pipeline is industry-backed.** Both benchmarks come from Qualcomm AI Research, which has released the datasets, evaluation code and models (LiveMamba, then Ego-MC-Bench with its synthetic Ego-CoMist data) on Hugging Face and GitHub. Qualcomm also supplies the chips for many of these glasses.
- **A cautionary real example.** In September 2025, during Meta's live Connect cooking demo, the glasses assistant twice told the chef he had "already combined the base ingredients" when nothing had been touched. Meta blamed Wi-Fi at the time, and a later report says it was attributed to many glasses in the room waking at once, so this was not necessarily a timing shortcut. But it is the exact failure this paper is about: a premature "done" that the video doesn't support, in front of an audience.

### How it ISN'T used (yet)

- **No shipped product I could find tracks steps and flags mistakes proactively.** Today's glasses assistants answer when asked; the "speak first, at the right moment" behavior is still described as future.
- **Leaderboard numbers on these benchmarks are now suspect.** This paper suggests that published per-step scores on Ego-MC-Bench did not demonstrate video understanding, and it recommends reporting the margin over the video-blind frontier from now on. Whether the community adopts that is open.
- **Big synthetic datasets weren't needed.** The published approach of generating about 25,000 synthetic counterfactual videos was beaten by 209 real videos and smart pairing, at least on this measure.

### Lineage

"Make the V in VQA matter" style balanced pairs for image questions (2017) -> vision-language models and egocentric datasets like Ego4D and HoloAssist (2021 to 2023) -> live guidance benchmarks QICD and Ego-MC-Bench (2025 to 2026) -> this paper: a no-peeking frontier plus clock-matched training pairs (November 2026) -> what you'll use: smart glasses like Ray-Ban Meta and Android XR that speak up on their own, ideally only when they've seen proof.

## Why it matters for Brendan

**Unstall.** A voice-first chief of staff lives or dies by when it interrupts. This paper gives you two portable tools. First, build a "blind baseline" for every proactive feature: before trusting that Unstall reminds an agent at the right moment because it understood the situation, check what a calendar-and-clock rule would score ("ping 10 minutes after every showing ends"). If your model can't beat that, it isn't adding intelligence yet. Second, the fix is about training data: pair "should speak" moments with "should stay quiet" moments that look identical on every shallow cue (same time of day, same client, same type of meeting), so the model has to use the real signal. The paper's finding that false alarms do the most damage matches what users feel: one bad interruption costs more trust than one missed nudge.

**Standard Physics.** You're building a camera-based checker (ADA compliance from a phone scan). The video-blind frontier is a great habit for any visual AI: ask what a model would score using only metadata (building type, year, square footage) and never the scan. If your accessibility checker's accuracy is mostly explained by "older buildings tend to fail," the scan isn't doing the work, and the paired-example trick (same building type, different actual ramp slope) is how you'd train past it.

**AR/XR and filmmaking.** If you ever direct or design an XR experience that guides people step by step (a training sim, an interactive cooking show), "speak when you see it" is a design rule as much as a modeling one. The paper's Figure 4 behavior, waiting silently when unsure instead of guessing, is what you want from a coach in someone's ear.

## Key terms

- **Proactive assistant**: an AI that decides on its own when to speak, rather than waiting to be asked.
- **Video-blind frontier**: the best trade-off any policy can reach without seeing the video; a model below it hasn't shown it uses the video.
- **Shortcut**: a cue that predicts the right answer on a benchmark without the skill the benchmark is meant to test (here, elapsed time).
- **Paired (contrastive) negative**: a "no" example chosen to match a "yes" example on every shallow cue, so only the real evidence separates them.
- **LoRA**: a cheap way to fine-tune a big model by training a small add-on instead of all its weights.
- **Mistake F1**: a 0 to 1 score that rewards flagging real mistakes and penalizes false alarms.

## If you only have 10 more minutes

Look at **Figure 1** (the two-step "same clock, different evidence" example, which is the whole idea in one picture) and **Figure 2** (the gray video-blind region with every published result inside it). Then read **Section 3, "Why the clock scores"**, which is a short, sharp lesson in how benchmarks get gamed by accident. Skip the supplement and the bootstrap statistics unless you plan to build an evaluation yourself.

## One question to think about

The paper's coach is rewarded for waiting silently when it isn't sure. For Unstall or Amelia, where is silence the right default, and where is a missed reminder worse than an unnecessary one? How would you measure that trade-off with your own "blind baseline"?

## Sources

- [Speak When You See It (arXiv 2611.30895)](https://arxiv.org/abs/2611.30895)
- [Speak When You See It, PDF](https://arxiv.org/pdf/2611.30895)
- [Qualcomm AI Research: Can Multi-Modal LLMs Provide Live Step-by-Step Task Guidance? (QICD)](https://arxiv.org/html/2511.21998v1)
- [NeurIPS 2026: Streaming Interventions, Can Video LLMs Correct Mistakes as They Occur? (Ego-MC-Bench)](https://neurips.cc/virtual/2026/poster/138994)
- [Streaming Interventions project page](https://apratimbh.github.io/livecookv2/)
- [MacRumors: Meta's Smart Glasses Gain Live AI and Live Translation (December 2024)](https://www.macrumors.com/2024/12/16/meta-smart-glasses-live-ai)
- [MediaPost: Meta Rolls Out Live AI Features On Ray-Ban Glasses](https://www.mediapost.com/publications/article/401944/meta-rolls-out-live-ai-features-on-ray-ban-glasses.html)
- [Meta: Hands-free cooking with AI glasses](https://www.meta.com/ai-glasses/cooking/)
- [remio: NYT Cooking on Meta glasses (secondhand report, September 2026)](https://www.remio.ai/post/nyt-cooking-on-meta-glasses-turns-a-failed-demo-into-a-real-kitchen-test)
- [Spilled: Meta's AI smart glasses live demo fails (September 2025)](https://spilled.gg/metas-ai-smart-glasses-demo-fails-assistant-starts-describing-cooking-steps-havent-happened-yet)
- [Google: Intelligent eyewear is coming this fall (I/O 2026)](https://blog.google/products-and-platforms/platforms/android/android-xr-io-2026/)
- [Popular Science: Google's Android XR smart glasses (May 2026)](https://www.popsci.com/gear/google-gemini-smart-glasses-announcement-details/)
