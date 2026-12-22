---
day: 89
title: "Delta3R: Delta Memory for Streaming 3D Reconstruction"
short_title: "Delta3R (a fixed-size memory that turns a long video into a 3D map)"
authors: "Yang Liu, Zhenwei Wang, Yijia Guo, Pengfei Wang, Chenjie Cao, Junta Wu, Penghao Zhao, Jinhao Zhang, Junran Peng, Tengfei Wang, Chunchao Guo, Zhaoxiang Zhang (Institute of Automation, Chinese Academy of Sciences, Tencent Hunyuan and others)"
year: 2026
link: "https://arxiv.org/abs/2612.31363"
track: "Frontier"
section: "Frontier"
tldr: "Delta3R builds a 3D map and camera path from a video as it plays, using a memory that never grows: after each frame it writes in only what the memory got wrong, which gives the best depth and 3D-shape accuracy among streaming methods while using a flat 12 GB of GPU memory whether the video is 100 or 10,000 frames long."
---

# Day 89: Delta3R: Delta Memory for Streaming 3D Reconstruction

Yang Liu and Zhenwei Wang (equal contribution), Yijia Guo, Pengfei Wang, Chenjie Cao, Junta Wu, Penghao Zhao, Jinhao Zhang, Junran Peng, Tengfei Wang (project lead), Chunchao Guo and Zhaoxiang Zhang. Groups: the Institute of Automation of the Chinese Academy of Sciences, Tencent (the work was partly done during an internship at Tencent Hunyuan), Peking University, Hong Kong Polytechnic University and others. Posted to arXiv on December 18, 2026, and the #2 paper of the day on Hugging Face on December 21. It is a preprint, so it has not been peer reviewed. [Read the paper](https://arxiv.org/abs/2612.31363). Track: Frontier.

**How I read it.** I read the full paper on arXiv, including the appendices, and the project page. The numbers come from the paper. The analogies, the walkthrough and anything marked "my illustration" are mine.

## TL;DR

To turn a long video into a 3D map on the fly without your memory bill growing forever, keep one fixed-size memory and, after each frame, write in only the part of the new frame that the memory failed to predict.

## What it builds on

- **Backpropagation (Day 2)**: the memory update here is literally one small step of the same "nudge to reduce error" idea, done live while the video plays.
- **ResNet (Day 8)**: the paper's pose head learns *small corrections* to an existing answer instead of the answer from scratch. That is ResNet's residual trick, applied to camera paths.
- **The Transformer (Day 9)**: the model is a Transformer that chops each frame into **tokens** (small image patches) and lets them "look at" each other through attention.
- **NeRF (Day 13)** and **3D Gaussian Splatting (Day 20)**: earlier ways to get 3D from photos, which needed slow per-scene fitting.
- On this site's frontier days: **ReMemSplat (Day 79)** also built 3D from a long walk-through video, by storing 3D blobs and adding only what's new. Delta3R attacks the same problem from the memory side: instead of storing more stuff, it keeps one fixed-size notepad and edits it. **Depth Pro 2 (Day 59)** and **MAGE (Day 82)** are about getting real-world distances, which matters for the limitations below.

## The world before this paper

Picture walking through a house filming on your phone. A computer should figure out two things as you go: where the camera is at each moment (the **camera pose**, meaning position plus which way it points) and how far away every pixel is (a **depth map**), which together give a **point cloud**, a 3D cloud of dots shaped like the house. In 2025, a model called **VGGT** (from Oxford and Meta, CVPR 2025 Best Paper) showed one neural network can do this from many photos in a single pass, no slow fitting. But VGGT looks at all frames at once: every patch attends to every other patch, so the work grows with the *square* of the number of frames, and it needs the whole video before it starts. That rules out live use on a robot, a headset or a phone during a scan. Streaming versions followed, and each had a trade-off. Some keep a sliding window of recent frames and throw older ones away, so they forget the kitchen by the time you reach the bedroom. Some keep a cache of past features that keeps growing until it runs out of GPU memory. Some retrain bits of the model during the video, which is slow. Everyone wanted a memory that is fixed in size, keeps useful old evidence, and can still be corrected when a new view shows the old guess was wrong.

## Core ideas

### 1. A memory that only writes what surprised it (the delta rule)

**What it is.** The **delta rule** is a way to update a memory by writing in only the *error*: the difference between what the memory predicted and what actually came in. It has been popular in language models over the last two years (it is inside Alibaba's Qwen3-Next and Moonshot's Kimi Linear, see "Where this is today"). Delta3R brings it to 3D.

**How it works, step by step.**

1. The memory is a fixed-size grid of numbers, called the **state**. Think of it as a lookup table that maps "keys" (a description of what a patch looks like) to "values" (what the model has learned about that patch's geometry).
2. A new image patch arrives with its own key and value.
3. The model asks the memory, "Given this key, what value would you predict?"
4. It compares the prediction with the real value. The gap is the **error**, or "delta."
5. It adds a scaled-down copy of that error into the memory. If the memory was already right, almost nothing changes. If it was wrong, it gets corrected.
6. Before writing, it also fades old contents slightly with a learned **retention gate** (a dial, one per channel, that decides how much of the old memory to keep). That makes room for new information.
7. Later, any patch can **read** the memory by sending its key and getting back a value.

Because the state never grows, the memory cost is the same at frame 10 as at frame 10,000.

**Analogy.** A good field notebook. You don't copy down everything you see on every page; you only write a correction when the world disagrees with your notes. "Hallway is longer than I thought: change 4 m to 5 m." Old notes slowly fade unless they keep being useful.

**A mental picture (my illustration, simplified).** Your memory believes the far wall is 4.0 m away. A new frame, from a better angle, says 5.0 m. The error is +1.0 m. With a write strength of 0.3, the memory now says 4.3 m. Another frame says 5.0 m again; the error is now only 0.7 m, so the memory moves to about 4.5 m. Evidence that agrees changes things less and less; evidence that disagrees keeps pulling. Real memories store patterns of numbers, not single distances, but the logic is the same.

### 2. Update once per frame, not once per patch (Frame-wise Delta Attention)

**What it is.** The paper's main invention, **Frame-wise Delta Attention (FDA)**. The language-model version of the delta rule writes one token at a time, strictly in order, because in a sentence each word may only look at words before it. That rule is called **causality**. But a video frame is not a sentence. All the patches in one frame are captured at the same instant, so there is no reason the top-left patch can't see the bottom-right one. Only *frames* need to be in order: frame 50 must not peek at frame 51.

**How it works.**

1. A whole frame arrives, several hundred patches plus a few special tokens (more on those below).
2. Every patch computes its own error against the memory, as in idea 1.
3. Each patch also gets its own **write strength**, a number between 0 and 1 the model learns to predict from the patch's content. Informative patches write harder; a patch of blank wall writes softly.
4. The memory is updated *once*, with a weighted average of all those corrections.
5. Every patch in the frame then reads from the updated memory.

So patches within a frame can share information in both directions, while frames stay in strict order.

**Analogy.** A student taking notes in a lecture. The token-by-token version updates the notes after every single word. FDA listens to the whole slide, then writes one combined correction. That is both smarter (you understand the slide as a whole) and faster (one write instead of a thousand).

**A nice discovery.** Nobody told the model which tokens matter. After training, the authors checked: the special tokens that carry camera information wrote harder than ordinary image patches in 97.8% of the layer and head combinations they measured, about 1.35 times harder on average. The model figured out on its own that "where is the camera" is the most important thing to remember.

**Speed.** Updating per frame in chunks of 4 frames also suits GPU hardware. Compared with the token-by-token version (called **KDA**, Kimi Delta Attention), the authors' implementation was 1.11 to 1.78 times faster going forward, 1.33 to 1.69 times faster in training, and used about 40% less peak memory in that module.

### 3. Short-term matching plus long-term memory (the hybrid backbone)

**What it is.** The delta memory is good at keeping a summary of everything, but it's blurry by design. To line up the current frame precisely with what it just saw, you want exact, detailed comparisons with recent frames. So Delta3R alternates two kinds of layers.

- **Anchored Sliding-window Attention (ASA)**: each frame does normal, precise attention over the last 64 frames, plus the first 8 frames of the video, called **anchors**. The anchors are never dropped. They fix the scale and the "origin" of the whole map, so measurements stay consistent.
- **FDA layers** (idea 2): the long-term notebook, placed at 5 of the model's 24 layers.

**Analogy.** Finding your way through a new building. You keep the last few rooms vividly in mind (the sliding window), you always remember the front door where you came in (the anchors), and you hold a vaguer but complete mental map of the whole place (the delta memory).

### 4. Two training tricks that make the camera path better

**Residual relative pose head.** Delta3R starts from VGGT's trained weights, and VGGT already has a part that predicts each camera's absolute position. Rather than throwing that away and training a new "how did the camera move since the last frame" predictor, Delta3R takes VGGT's guess, converts it into frame-to-frame moves, and trains a small add-on that only predicts *corrections*. The add-on starts by predicting zero correction, so on day one it behaves exactly like VGGT and can only improve. (This is ResNet's residual idea again.) Taking this away and predicting moves directly caused the biggest damage in their tests.

**Intermediate camera supervision.** During training, they also ask a middle layer of the network to predict the camera, not just the final layer. **Supervision** means giving the model a right answer to learn from. Checking the work halfway encourages the middle layers to carry geometry information. Removing it cut the 3D shape score by about a quarter (24.6%) in their ablation.

**Analogy.** An editor marking up a decent draft beats writing from scratch; a coach who checks your form mid-swing beats one who only looks at where the ball landed.

## Walkthrough: one frame arriving

1. Frame 300 of your house video arrives. An image encoder chops it into patches and turns each into a token.
2. In the matching layers, each token compares itself with tokens from frames 236 to 299 and with the 8 anchor frames from the start.
3. In the memory layers, the frame's tokens ask the delta memory what it expects, compute their errors, and the memory takes one weighted correction. Camera tokens push harder than patches of blank wall.
4. The depth head turns image tokens into a depth map for frame 300.
5. The pose head turns camera tokens into "how the camera moved since frame 299," as a correction on VGGT's guess.
6. Depth plus pose gives frame 300's dots in the shared 3D map. Frame 301 arrives. GPU memory use has not grown.

For very long videos, there's an optional **Visual Odometry (VO) Mode**: process 64-frame windows with 8 frames of overlap, stitch each new window onto the map, and run **loop closure** (when you return somewhere you've been, snap the path so the two visits line up).

## What they showed

**The test.** **SpatialBench Dense**, a benchmark of 109 scenes from 15 datasets, plus 10 Oxford college walk-throughs the authors added: 119 scenes, 16 datasets, about 560 frames per scene on average. Indoor, outdoor, driving, aerial and synthetic scenes. They compared against 12 other methods: classic **SLAM** systems (simultaneous localization and mapping, the long-standing robotics approach), methods that retrain during the video, and other streaming models.

**Main results (Direct Mode, one pass, no loop closure).** Selected numbers from Table 1:

| Method | Camera accuracy (AUC@30, higher is better) | Depth accuracy (share of pixels close to right) | 3D shape score (F-Score, higher is better) |
| --- | --- | --- | --- |
| Delta3R, Direct | **0.663** | **91.1%** | **0.551** |
| Delta3R, VO Mode | **0.723** | 90.3% | 0.518 |
| LingBot-Map (strongest rival) | 0.637 | 81.4% | 0.505 |
| VGGT-SLAM | 0.615 | 78.7% | 0.349 |
| HorizonStream (closest design: token-wise KDA) | 0.453 | 73.4% | 0.227 |

In plain terms: in a single live pass, Delta3R had the best camera estimates of any rival, nearly 10 points better depth accuracy than the next best, and a 9% better 3D shape score. Its average depth error was 22.7% lower than the best rival's.

**Memory.** On a video stretched to 10,000 frames, Delta3R's peak GPU memory stayed flat at 11.91 GiB (gibibytes, close to gigabytes) the whole way from 100 frames. At 10,000 frames, HorizonStream needed 25.11 GiB, LingBot-Map 27.41 GiB and Abot-Recon 52.54 GiB. Speed grew roughly in a straight line with video length and was close to LingBot-Map's, so the win here is memory, not raw speed.

**What each piece is worth (ablations).** An **ablation** removes one part and measures the damage. On a smaller 12-layer version:

- Swapping FDA for LingBot-Map's style of memory cut camera accuracy by 14.1% and the 3D shape score by 29.3%.
- Swapping FDA for token-by-token KDA cut them by 1.7% and 5.2%: smaller, but consistent with "per frame beats per token."
- Giving every patch in a frame the same write strength cut them by 1.6% and 5.9%.

**Why it's convincing.** A wide benchmark (16 datasets, many scene types), strong recent rivals, an ablation for every design choice, and a clean efficiency story. **Why it's interesting.** It shows an idea developed for long-context chatbots transfers directly to 3D vision, once you respect what's different about images (no order inside a frame).

## Limitations

- **Drift isn't solved.** Over long paths, small errors add up and the map slowly bends. In Direct Mode, Delta3R's overall trajectory error was 1.1% *worse* than LingBot-Map's. The authors say this plainly: bounded memory does not guarantee long-range consistency.
- **The fix costs geometry.** VO Mode, with resets and loop closure, gives the best camera path (34.5% lower trajectory error than Direct Mode) but worse depth and 3D shape (F-Score down 6%). You choose: good map or good path.
- **Not real-world units.** The scale is set by the first 8 frames, not in meters. To measure a doorway you'd need another source of true scale.
- **Needs a serious GPU.** 12 GB of GPU memory is fine for a server or a robot with a graphics card, not for running on a phone today.
- **Not yet released.** The code repository says weights are "coming soon," so nobody outside the team can check it yet.
- **Their own metric choice.** The headline trajectory metric divides each scene's error by its size, to stop huge outdoor scenes dominating. That's reasonable, and they also report the standard version in the appendix, but it's worth knowing.
- **Static scenes.** The tests focus on mostly still scenes; people walking through the shot are not a focus.

## Where this is today

### How it IS used

The paper is four days old, so no product uses Delta3R itself. But both of its parents are very much alive.

- **Delta-rule memory in chatbots.** Alibaba's **Qwen3-Next 80B-A3B** and **Qwen3.5 397B** mix three Gated DeltaNet layers (a delta-rule memory) for every one ordinary attention layer. Moonshot AI's **Kimi Linear** uses KDA, the exact token-wise mechanism Delta3R improves on for images, and claims up to 75% less memory for its cache and up to 6 times faster generation at a 1-million-token context. Delta3R is a direct transplant of this line into 3D vision.
- **Feed-forward 3D reconstruction.** **VGGT**, from Oxford's Visual Geometry Group and Meta, won Best Paper at CVPR 2025 and is the starting checkpoint for Delta3R. Its descendants now fill the benchmark tables.
- **Open streaming rivals you can run today.** **LingBot-Map** (open code and weights) runs at about 20 frames per second over sequences of more than 10,000 frames. **MASt3R-SLAM**, from Andrew Davison's lab at Imperial College, does real-time dense mapping at about 15 frames per second without needing camera calibration.
- **Consumer room scanning.** Apple's **RoomPlan** framework uses the iPhone camera, **LiDAR** (a laser depth sensor) and trained ML models to recognize walls, doors, windows and furniture and export a 3D room model. **Polycam** offers LiDAR scanning, room-mode floor plans, photo-based capture and Gaussian splats, including a 3D scanner mode that works without LiDAR. I couldn't verify whether either uses VGGT-style models under the hood, so treat them as the product category this research feeds, not confirmed users.

### How it ISN'T used

- **Global attention over the whole video** (VGGT as-is) does not stream: it needs every frame up front and its cost grows with the square of the length. That's what this whole line of work replaces for live use.
- **Growing caches** of past features (the approach of several rivals) run out of memory on long videos; Delta3R's 10,000-frame test shows the gap.
- **Token-by-token delta memory on images**, as in HorizonStream, is what Delta3R argues against: images don't need word-by-word order inside a frame.
- **Pure end-to-end memory is not enough yet.** Even here, the best camera path needs classic SLAM tools bolted on (window resets, stitching, loop closure). Old-school geometry is still doing real work.

### Lineage

Classic SLAM and structure-from-motion (hand-built maps plus heavy optimization) -> DUSt3R and MASt3R (a network reconstructs from pairs of photos) -> VGGT (many photos in one pass, 2025) -> streaming models with memory (CUT3R, LingBot-Map) -> Delta3R (delta-rule notebook borrowed from long-context chatbots) -> what you use today: LiDAR-plus-ML scanning in apps like RoomPlan and Polycam.

## Why it matters for Brendan

**Standard Physics.** This is close to your exact pipeline: someone walks a space with a phone camera and you need an accurate 3D model to check for accessibility issues. Three practical takeaways. First, streaming with a fixed memory is what lets a scan cover a whole building, not just one room, without the server choking; Delta3R's flat 12 GB at 10,000 frames is the property to look for. Second, the paper's own trade-off maps onto your needs: an ADA check cares more about precise geometry (door widths, ramp slopes) than a perfect camera path, which points toward its Direct Mode. Third, its biggest gap for you is units: the output has no real-world scale. You'd pair it with the phone's LiDAR, a depth model like Depth Pro 2 (Day 59), or a known-size object trick like MAGE (Day 82) before measuring anything. Realistically, run it on a server after upload, not on the phone, and wait for the weights; LingBot-Map is the open option you could test now.

**Amelia and permissioned relationship memory.** The delta rule is a clean design idea for any memory that must stay small: don't append every conversation; keep a compact profile per person and only write in what *surprised* the current profile, with older beliefs slowly fading unless reinforced. "Sam said he moved to Austin" is a big error against "Sam lives in Denver" and should write hard; a fifth mention of his dog barely needs a write. Delta3R's learned write strengths are the same idea as deciding which moments in a conversation deserve to change memory. This is a conceptual borrow, not a drop-in component, but it's a useful mental model when you design what Amelia stores.

## Key terms

- **Camera pose**: where a camera is and which way it points at a given moment.
- **Depth map**: an image where each pixel stores how far away that point is instead of its color.
- **Streaming (causal) reconstruction**: building the 3D map frame by frame as video arrives, never using future frames.
- **Delta rule**: updating a memory by writing in only the error between what it predicted and what actually arrived.
- **Drift**: small errors that pile up over a long path, slowly bending the map.
- **Loop closure**: noticing you've returned to a place you've seen and snapping the map so both visits line up.

## If you only have 10 more minutes

Read **Section 1 (Introduction)** with **Figure 2**, which shows the whole system in one picture, then **Section 3.1.1 (Update Rule)** for the core idea; you can skim the equations and just read the sentences around them. Then look at **Table 1** and **Section 4.3 (Ablation Study)**. The **project page** has animated diagrams comparing token-wise and frame-wise updates that are worth a minute. Skip **Section 3.1.2** (the GPU math) and **Appendix A.1** (its derivation), and the training-data tables in A.8 to A.10.

## One question to think about

Delta3R remembers by writing in only what surprised it, and lets everything else slowly fade. For a memory about a *person* rather than a room, which facts should be allowed to fade, and which should never fade no matter how rarely they come up?

## Sources

- [Delta3R paper (arXiv abstract page)](https://arxiv.org/abs/2612.31363)
- [Delta3R paper (full text, HTML)](https://arxiv.org/html/2612.31363)
- [Delta3R project page](https://dekuliutesla.github.io/delta3r.github.io/)
- [WorldMirror 3 and Delta3R code repository (weights not yet released)](https://github.com/Wang-pengfei/WorldMirror-3)
- [Hugging Face paper page](https://huggingface.co/papers/2612.31363)
- [Kimi Linear paper (KDA)](https://arxiv.org/abs/2510.26692)
- [Sebastian Raschka: hybrid attention architectures (Qwen3-Next, Qwen3.5, Kimi Linear)](https://sebastianraschka.com/llm-architecture-gallery/hybrid-attention/)
- [Oxford: VGGT wins Best Paper at CVPR 2025](https://eng.ox.ac.uk/news/oxford-researchers-awarded-best-paper-at-cvpr-2025)
- [LingBot-Map on Hugging Face](https://huggingface.co/papers/2604.14141)
- [MASt3R-SLAM paper](https://arxiv.org/abs/2412.12392)
- [Apple RoomPlan documentation](https://developer.apple.com/documentation/roomplan)
- [Polycam on the App Store](https://apps.apple.com/app/id1532482376)
