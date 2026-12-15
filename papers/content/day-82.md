---
day: 82
title: "MAGE: Metric Agentic Geometry Estimation using Accidental Rulers"
short_title: "MAGE (an AI agent measures the world using laptops, doors and people as rulers)"
authors: "Guangzhao He, Linyi Jin, Pratul P. Srinivasan, George Kopanas, Noah Snavely, Aleksander Hołyński, Jonathan T. Barron, Philipp Henzler, Dor Verbin, Hadar Averbuch-Elor, Wei-Chiu Ma (Google DeepMind, Cornell University)"
year: 2026
link: "https://arxiv.org/abs/2612.17342"
track: "Frontier"
section: "Frontier"
tldr: "A single photo can't tell you whether a room is real or a dollhouse, so Google DeepMind and Cornell built an AI agent that spots everyday objects with known sizes (a laptop model, a light switch plate, an adult), looks their sizes up online, and uses them to put real meters on the scene, then used that slow agent to label 100,000 video frames and trained a fast model on them that cuts average depth error by about 24% versus the best existing models."
---

# Day 82: MAGE: Metric Agentic Geometry Estimation using Accidental Rulers

Guangzhao He, Linyi Jin, Pratul P. Srinivasan, George Kopanas, Noah Snavely, Aleksander Hołyński, Jonathan T. Barron, Philipp Henzler, Dor Verbin, Hadar Averbuch-Elor and Wei-Chiu Ma, from Google DeepMind and Cornell University. Noah Snavely and Jon Barron are two of the most influential people in 3D vision (Barron co-wrote NeRF, Day 13). Submitted to arXiv on December 10, 2026, and featured on Hugging Face Daily Papers on December 14. [Read the paper](https://arxiv.org/abs/2612.17342). Track: Frontier.

A note on this brief: I read the paper text, including the supplement's ablations, limitations and failure cases. The analogies and the worked example with round numbers are mine (the paper doesn't walk through one numerically); every result number is the paper's.

## TL;DR

To turn a photo's 3D shape into real-world meters, look for things in the picture whose size you already know, like a laptop or a light switch plate, and use them as rulers; do that carefully with an AI agent on a huge pile of videos, then teach a fast model from the agent's most confident answers.

## What it builds on

- **Attention Is All You Need (Day 9)**: the depth model and the vision-language model doing the reasoning are both Transformers.
- **RAG (Day 14)**: the agent retrieves object sizes from Google Search instead of trusting its own memory, the same "look it up, then answer" idea.
- **CLIP (Day 15)**: vision-language models that connect pictures to words are what let the agent say "that's a 13-inch MacBook Air."
- **ReAct (Day 18)**: the agent reasons, calls tools (a segmenter, a matcher, web search), and checks its work in a loop.
- **NeRF (Day 13) and 3D Gaussian Splatting (Day 20)**: same research community, and the same need for 3D scenes in true real-world units.
- Recent frontier days: **Depth Pro 2 (Day 59)**, Apple's model that predicts real-meter depth from one camera, is exactly the kind of model MAGE competes with. **Agentic Geometric Perception (Day 72)** had a coding agent write custom 3D-measurement programs per photo. MAGE goes a step further: it uses the agent as a teacher and then throws the agent away at test time.

## The world before this paper

AI models have become very good at guessing the **shape** of a scene from one photo: which wall is farther, how the table slopes, where the chair sits relative to the window. That's called **relative geometry**. What they're bad at is **metric scale**: whether that table is 1 meter long or 10 centimeters long. And it's not a fixable bug in the usual sense: from pixels alone, a real kitchen and a perfect dollhouse kitchen look identical. Light and perspective can't tell millimeters from kilometers. Models that do output meters (Depth Pro, MoGe-2, Depth Anything 3's metric version) learned scale from training data with true measurements, which mostly comes from synthetic 3D worlds or from special sensor rigs (laser scanners, depth cameras) in a narrow set of places like offices and streets. So they're accurate in places that look like their training data and drift elsewhere. Phones solved this with hardware: Pro iPhones have a **LiDAR** sensor (a tiny laser range finder), and that's what lets Apple's Measure app measure a person's height. Most cameras, and most videos already on the internet, have no such sensor.

## Core ideas

### 1. Accidental rulers: the world is full of objects with known sizes

**What it is.** An **accidental ruler** is any object in a scene whose real size you can know or look up, even though nobody put it there to measure with. A person who wants scale in a photo will often hold up a credit card or a coin. MAGE's insight is that most scenes already contain such objects.

**How it works.** The paper sorts accidental rulers into three kinds, based on how sure you can be of their size:

1. **Known size**: an exact number you can look up. A specific car model (a Toyota RAV4), a specific laptop or monitor, a standard light switch plate, a license plate, a brick. If the laptop line comes in a couple of sizes, the agent keeps both as possibilities.
2. **Known distribution**: no single number, but a well-understood range. Adult height, a hat, a piece of fruit. An adult is probably 150 to 190 cm, most likely near the middle.
3. **Sample-based**: no published standard, so the agent gathers examples. For a coffee table, it does a reverse image search (up to 20 web pages), reads off the listed sizes, and fits a range to them.

Each kind is stored as a **probability distribution**: a curve saying how likely each possible size is. A RAV4's curve is a sharp spike; a person's is a wide hill.

**Analogy.** A detective sizing up a room from a photo: "That's a standard door, those are standard bricks, that's a 13-inch laptop. So the room must be about this big." Nobody brought a tape measure, but the room is full of them.

### 2. Combining many imperfect rulers into one answer

**What it is.** One object gives a rough scale. Several objects that agree give a confident one. MAGE combines all of them with a careful voting system that ignores liars.

**How it works, step by step.**

1. A depth model (Microsoft's MoGe-3 for single photos, or a video model called VGGT for clips) builds the scene's relative 3D shape: correct proportions, unknown units.
2. Real 3D = relative 3D times one unknown number, the **scale factor**. Find that one number and every distance in the scene becomes real meters.
3. For each ruler, the agent measures its length in the model's made-up units. Then "real size divided by measured size" is one vote for the scale factor.
4. A person's vote is fuzzy (heights vary); a car model's vote is sharp. The math weights them accordingly: it multiplies the probability curves together and picks the scale that best satisfies all of them at once. This is a **MAP estimate** (maximum a posteriori: the single most likely answer given all the evidence). It works in **log space**, meaning it compares ratios rather than differences, so being off by "twice too big" counts the same as "half too small."
5. Some votes are just wrong: the agent misidentified an object, or picked the wrong edge. **RANSAC** (Random Sample Consensus, a classic outlier-rejection trick) tries each vote as the answer and counts how many others land within about 10% of it. The answer with the most agreeing votes wins; the rest are thrown out.
6. Finally the method checks how spread out its final answer is. If the evidence is thin or contradictory, it **refuses to answer** for that image. It answers only when it's confident.

**Analogy.** Asking five people in a room to guess its length. Two are architects (narrow, trustworthy guesses), two are average people (fuzzy guesses), and one misheard the question and says "300 meters." You drop the 300, lean on the architects, and if the architects disagree with each other, you say "I don't know" instead of averaging nonsense.

### Walkthrough: one photo, three rulers (my round numbers)

1. A kitchen photo. The depth model says the counter is 2.0 units long, but what's a unit?
2. The agent finds a laptop and identifies it as a 13-inch MacBook Air. It looks up the width: about 30 cm. The laptop measures 0.30 units. Vote: 1 unit = 1.0 meter. Sharp vote.
3. It finds a standard light switch plate, about 11.5 cm tall. It measures 0.115 units. Vote: 1 unit = 1.0 meter. Sharp vote, agrees.
4. It finds a person, measured at 1.5 units. Adults are usually 1.5 to 1.9 m. Vote: 1 unit = roughly 1.0 to 1.27 meters. Fuzzy vote, consistent.
5. It also "finds" a coffee mug, but mistook a tall vase for it. Vote: 1 unit = 2.5 meters. RANSAC sees nobody agrees and drops it.
6. Combined answer: 1 unit = 1.0 meter, with a tight spread. Accepted. The counter is 2.0 m.

### 3. The agent behind it: careful measuring, not just guessing

**What it is.** The measuring is done by an agentic pipeline built around Google's Gemini 3.5 Flash, a **vision-language model** (VLM: a model that reads images and text together), plus specialist tools.

**How it works.**

1. **Find candidates.** The VLM lists objects that could serve as rulers. **SAM 3** (Meta's Segment Anything model) outlines each one pixel-by-pixel, and a second VLM call double-checks each outline. In videos, a matching model (RoMa V2) tracks the same object across frames.
2. **Pick exact endpoints.** This is the clever bit. VLMs are notoriously bad at pointing at precise pixels. So instead of asking "where's the laptop's corner?", the system computes candidate corner points along the object's outline (with a classic corner detector) and asks the VLM to *choose* two from a numbered set. Multiple choice beats free drawing.
3. **Sanity checks.** Endpoints can't sit on the image border (the object might be cut off). The measured width and height should be at right angles (within 25 degrees). In video, the measurement should stay consistent when projected into other frames.
4. **Look up sizes** with Google Search or reverse image search, as described above.
5. **Combine** with the voting from idea 2.

The authors compared this to simply handing OpenAI's Codex coding agent the same tools and model and a description of the steps, letting it improvise. Their structured pipeline was much more accurate (error of 13.9% vs 21.3% across all images), so careful design still beat a general-purpose agent, at least with today's models.

### 4. The agent as teacher: label 100,000 frames, then train a fast model

**What it is.** The agent is slow (about 11 seconds per image of GPU time plus Gemini calls), costs about $1.44 per image, and only answers on about 7% of single photos. Useless as a product. But it's an excellent **data labeler**. The paper's real move is **distillation**: using a slow, careful system to create training data for a fast one.

**How it works.**

1. Start with 2.3 million video clips from public datasets: kitchen videos filmed from head-mounted cameras (EPIC-KITCHENS, HD-EPIC), people doing skilled activities (Ego-Exo4D), walk-through scenes (DL3DV-10K), and a large varied web video collection (SpatialVID, the biggest source).
2. Run the agent. It labels 460,930 frames with a real-world scale.
3. Keep only the 100,000 most confident labels (lowest spread). That's the dataset, called **RulerDepth-100K**.
4. Take MoGe-3, a strong existing model that already predicts relative shape very well. **Freeze** its shape-predicting part (don't change it), copy its image-reading backbone (a **DINOv2 ViT-L**, a widely used Transformer image encoder from Meta), and train only that copy to output the one scale number. More confident labels get more weight during training.
5. The result, **MAGE**, is an ordinary fast model: give it any photo, get real-meter 3D back, no agent, no web search, no refusal.

**Analogy.** A master tailor who measures by hand, slowly, and only when the light is perfect. You don't hire them for every customer. Instead, you have them carefully measure 100,000 people, then train apprentices on those measurements, and the apprentices learn to eyeball sizes on anyone, instantly.

**Why it's surprising.** Videos from the internet contain endless variety (gardens, garages, markets) that no sensor rig ever visited. The accidental-ruler trick turns any of them into training data with true scale. The authors found that training on their 100K frames beat training on MoGe-3's own data even when that had 50 times more frames.

## What they showed

**How to read the scores.** **AbsRel** (absolute relative error) is the average percentage by which the predicted distance is off; lower is better, so 10 means "typically 10% off." **δ1** (delta-1) is the share of pixels whose predicted depth is within 25% of the truth; higher is better.

**The fast model (MAGE) on seven standard test sets, indoors and outdoors, photos it never trained on:**

| Model | Average AbsRel (lower is better) | Average δ1 (higher is better) |
| --- | --- | --- |
| **MAGE** | **10.88** | **88.40** |
| MoGe-2 (Microsoft) | 14.36 | 79.83 |
| MoGe-3 (Microsoft) | 14.70 | 77.18 |
| UniK3D | 14.78 | 84.86 |
| Depth Anything 3 (ByteDance) | 15.55 | 73.93 |
| Depth Pro (Apple, 2024) | 23.92 | 62.70 |

That's a 24.2% cut in average error versus the best rival. But the average hides something: per dataset, MAGE wins only 4 of 7. It loses to specialists on NYUv2 (indoor rooms), KITTI (driving) and iBims-1 (indoor), where some rivals were trained on very similar data. MAGE's strength is being good everywhere rather than best somewhere. (Note: the newer Depth Pro 2 from Day 59 isn't in this table.)

**The agent itself, when it chooses to answer:**

- On the 7.1% of single photos it accepted, error was 6.6%, versus 11.1% for MoGe-2 on those same photos.
- On the 18% of video clips it accepted, error was 6.0%, versus 11.3% for the best rival (Depth Anything 3).
- Forced to answer on every photo, it was still slightly better than MoGe-2 (13.9% vs 14.4%).
- Tighter confidence thresholds pushed error down to about 4%. The more the agent is allowed to say "I don't know," the more accurate it is when it speaks.

**What the ablations showed.** Removing individual pieces of the agent (endpoint verification, RANSAC, weighted voting) each cost a little accuracy, not a lot; no single trick is the magic. About 100,000 training images turned out to be the sweet spot, and training cheaply with LoRA (only about 6% of the parameters) matched training everything.

## Limitations

- **The agent rarely answers.** It accepts 7.1% of photos and 18% of videos, because most scenes lack enough recognizable rulers with findable sizes. Fine for making training data, not as a live tool.
- **Garbage in from the VLM.** If the model misidentifies an object or retrieves the wrong size, the whole scene is off. The paper's own failure case: on a road photo, the agent assumed the smallest standard traffic-sign size, but the signs were bigger, so the whole scene came out 14% too small.
- **Scale only.** MAGE fixes the one global number. If the underlying depth model got the shape wrong (a bent wall, a squashed room), MAGE doesn't fix that.
- **Not the best everywhere.** It loses to specialists on 3 of 7 test sets.
- **The careful pipeline may stop mattering.** With a much stronger VLM (GPT-6 Astra), the gap between their hand-designed pipeline and a general agent nearly vanished (5.9% vs 5.1% error on a 40-image test). Future agents may not need the scaffolding.
- **No release announced.** The paper points to a project page with interactive 3D results but doesn't say the code, dataset or model will be released.
- **Still roughly 10% average error.** Great for research, but a 10% error on a 32-inch doorway is 3 inches. More on that below.

## Where this is today

### How it IS used

- **Metric depth from one camera is a real, shipping category.** Microsoft's **MoGe-2** is open source under the MIT license with metric-scale checkpoints, and MoGe-3 (released August 2026) is the base MAGE is built on. ByteDance's **Depth Anything 3** has a "Metric-Large" variant that outputs depth in meters and is built into **ComfyUI**, the popular open-source tool for generative image and video workflows. Apple shipped **Depth Pro** and now Depth Pro 2 (Day 59).
- **Phones mostly measure with hardware, not AI.** Apple's Measure app measures objects and, on Pro models from the iPhone 12 Pro onward, a person's height, using the LiDAR sensor. That's the reliable path today, and it only exists on premium devices.
- **MAGE itself** is research from this month. I found no product using it, and no released code yet.

### How it ISN'T used

- **Deliberate reference objects** (putting a credit card or a printed checkerboard in the shot) are the manual ancestor of accidental rulers. They work but require the user to plan ahead; MAGE's point is that the reference is usually already there.
- **Learning scale only from sensor-captured or synthetic data** is the approach MAGE argues has hit its limits, because those datasets cover too few kinds of places.
- **Using an agent at test time for measurement** is, per this paper, too slow, costly and picky for products. The agent's job is to make training data.

### Lineage

Manual reference objects in photos -> learned depth from sensor and synthetic data (Depth Pro, MoGe, Depth Anything) -> agents that reason about 3D with tools (Day 72) -> MAGE: an agent finds accidental rulers in web video, labels it, and a fast model learns real-world scale from those labels.

## Why it matters for Brendan

**Standard Physics.** This is the most directly relevant paper to Standard Physics so far. Your core problem is turning a phone scan into trustworthy measurements, and most of your users won't have a LiDAR iPhone. Three takeaways. First, ADA spaces are *full* of accidental rulers with legally standard sizes: switch plates, outlet covers, standard door heights, toilets, grab bars, parking-space markings, bricks. A domain-specific "ADA ruler library" would be much sharper than the general web lookups MAGE uses. Second, copy the refusal habit: MAGE is only highly accurate when it says "I'm confident." For accessibility compliance, an honest "couldn't verify this doorway; please measure it or add a reference" is far better than a confident wrong pass. Third, be clear-eyed about precision: around 10% average error is a big research win but not enough for a 32-inch clear-width rule. The realistic product is a triage tool (flag likely problems, request a tape measure or LiDAR for borderline ones), not a certification tool.

**The agent-as-teacher pattern** applies more broadly: if you have a slow, expensive, careful process (an agent with web search, or a human expert), run it on lots of examples, keep only the confident answers, and train something cheap from them. That's how you could eventually build Standard Physics' own model from scans your early users upload.

## Key terms

- **Relative geometry**: a scene's 3D shape with correct proportions but unknown units.
- **Metric scale**: the single number that converts relative geometry into real meters.
- **Accidental ruler**: an object already in a scene whose real size can be known or looked up.
- **RANSAC**: an outlier-rejection method that picks the answer most other measurements agree with.
- **Distillation**: training a fast model to imitate the outputs of a slower, better one.
- **AbsRel**: average percentage error in predicted distance; lower is better.

## If you only have 10 more minutes

Look at **Figure 1 and Figure 2** (the pipeline diagram) to see the whole idea, then read **Section 3.1** on the three kinds of size distributions, which is the conceptual heart. Then skim **Table 1** and **Figure 7** (accuracy rising as the confidence threshold tightens), which is the best picture of "refusing to answer pays off." Skip the training-loss details in Section 5 and most of the supplement unless you want the per-dataset numbers.

## One question to think about

MAGE is most accurate when it's allowed to say "I don't know" on 93% of photos. For an accessibility-check product, what share of "I can't tell, please measure this one by hand" answers would users tolerate before the app stops feeling useful, and how would you design the experience so that a refusal feels helpful instead of like failure?

## Sources

- [MAGE: Metric Agentic Geometry Estimation using Accidental Rulers (arXiv 2612.17342)](https://arxiv.org/abs/2612.17342)
- [Hugging Face Daily Papers, December 14, 2026](https://huggingface.co/papers/date/2026-12-14)
- [deeplearn.org listing with submission date](https://deeplearn.org/arxiv/892917/mage:-metric-agentic-geometry-estimation-using-accidental-rulers)
- [Microsoft MoGe on GitHub (MoGe-2 and MoGe-3)](https://github.com/microsoft/moge)
- [ComfyUI docs: Depth Anything 3, including Metric-Large](https://docs.comfy.org/tutorials/utility/depth-anything-3.md)
- [ByteDance Seed: Depth Anything 3](https://seed.bytedance.com/en/blog/seed-research-depth-anything-3-a-single-transformer-architecture-for-space-reconstruction-from-any-views)
- [Apple Support: Use the Measure app](https://support.apple.com/en-asia/102468)
- [MacRumors: iPhones can measure a person's height (LiDAR models)](https://www.macrumors.com/2025/02/07/iphone-measure-persons-height)
