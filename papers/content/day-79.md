---
day: 79
title: "Feed-Forward Long Sequence Streaming 3D Gaussian Splatting with Token Memory Retrieval"
short_title: "ReMemSplat (build a 3D scene from a long walk-through video, adding only what's new)"
authors: "Honggyu An, Mungyeom Kim, Minkyeong Jeon, Jisang Han, Jaewoo Jung, Sunghwan Hong, Takuya Narihira, Kazumi Fukuda, Donghwan Shin, Yuki Mitsufuji, Seungryong Kim"
year: 2026
link: "https://arxiv.org/abs/2612.17335"
track: "Frontier"
section: "Frontier"
tldr: "ReMemSplat turns a long stream of video frames into a 3D scene in one pass per chunk by checking what it has already built, adding new 3D blobs only where the scene is missing or wrong, and fixing old blobs that new frames contradict, which beats every offline and streaming rival while using far fewer blobs and handling sequences too long for other models."
---

# Day 79: Feed-Forward Long Sequence Streaming 3D Gaussian Splatting with Token Memory Retrieval

Honggyu An, Mungyeom Kim, Minkyeong Jeon, Jisang Han, Jaewoo Jung, Sunghwan Hong, Takuya Narihira, Kazumi Fukuda, Donghwan Shin, Yuki Mitsufuji and Seungryong Kim, from KAIST AI (Seungryong Kim's computer vision lab), the ETH AI Center in Zurich, and Sony Group Corporation. Posted to arXiv on December 10, 2026; the model is called **ReMemSplat**. [Read the paper](https://arxiv.org/abs/2612.17335). Track: Frontier.

A note on this brief: I read the full HTML version of the paper, including the appendix. The analogies and the walkthrough are mine; the numbers are the paper's.

## TL;DR

To build a 3D model of a big space from a long video without the model getting heavier, blurrier and more confused with every new clip, check what you've already built, only add 3D pieces where something is missing or wrong, and let new footage correct old pieces it contradicts.

## What it builds on

- **3D Gaussian Splatting (Day 20)**: the scene is stored as millions of tiny, soft, colored 3D blobs called Gaussians. This paper is a direct descendant.
- **NeRF (Day 13)**: the original "learn a scene from photos and render new viewpoints" idea that splatting replaced for speed.
- **Transformer (Day 9)**: the decoder and the refiner are attention-based networks that let pieces of the scene "look at" image features and at each other.
- **RAG (Day 14)**: the "token memory retrieval" is retrieval applied to 3D: instead of fetching relevant documents, the model fetches the relevant pieces of the scene it already built.
- **ResNet (Day 8)**: a ResNet encoder turns error maps into features for the refiner.
- Recent frontier days on 3D: **π^4 (Day 57)** turned photos and video into moving 3D scenes, **Depth Pro 2 (Day 59)** measured real distances from one camera, and **Agentic Geometric Perception (Day 72)** wrote measuring programs per photo. Today's paper is about the next practical step: keeping a 3D scene growing and correct as a camera keeps moving.

## The world before this paper

There were two ways to get a Gaussian splat of a space, and both broke on long captures. The classic way, **per-scene optimization**, takes all your photos and grinds on them for minutes to hours until the blobs explain every photo. It looks great but is slow (Meta's Hyperscape Capture, for example, uploads your room scan to Meta's servers and can take up to 8 hours). The newer way, **feed-forward** splatting, trains a network once on thousands of scenes so it can look at new photos and spit out the blobs in a single pass, in seconds. But feed-forward models usually look at all photos at once, so memory explodes as the video gets longer: on a 2,803-frame sequence in this paper, every offline model ran out of memory on an 80 GB H100 GPU. The fix people tried was **streaming**: feed the video in chunks and add each chunk's blobs to a growing scene. That created two new problems. First, each chunk re-creates blobs for surfaces the scene already has, so the same wall gets built five times, slightly misaligned each time, and errors pile up (called **drift**). Second, because every blob is semi-transparent and blends with whatever is behind it, a few bad blobs from one chunk can float in front of good surfaces and ruin views from earlier chunks. The paper calls this **interference**.

## Core ideas

### 1. Only build where the scene is missing or wrong

**What it is.** Before generating anything for a new chunk of frames, ReMemSplat renders the scene it has built so far from the new camera positions and compares that picture to the real frames. Where the old scene already explains what the camera sees, it generates nothing. New blobs go only where there's a gap or a mistake. The paper calls this the **3D Gaussian spatial memory**.

**How it works, step by step.**

1. A new chunk of frames arrives (24 frames at a time in the tests), along with each frame's camera position. The paper assumes these positions are known.
2. For each frame, the model renders the existing scene from that exact viewpoint. This produces two maps. An **opacity map** shows which pixels are covered by any blobs at all. An **error map** shows where the rendered image disagrees with the real photo.
3. A tiny network fuses those two into a **coverage map**: a score per pixel for "how well is this already reconstructed?"
4. The model's image features are grouped into clusters with **k-means** (an algorithm that groups similar points around centers). Here it's *weighted* k-means: poorly covered regions count heavily, well-covered regions count for almost nothing. So the cluster centers, which become **query tokens** (seeds that each grow into a little bundle of Gaussians), land almost entirely in new or broken areas.
5. Even the *number* of seeds scales with how much is new. Walk down a hallway you've already scanned and the model adds very little; turn into a new room and it adds a lot.

This only works because the base model is **query-based**: it builds blobs from a set of seeds you choose, rather than predicting one blob per pixel of every frame. Pixel-aligned models have no clean way to say "don't make blobs here." Choosing where to plant seeds is the control knob.

**Analogy.** Painting a mural while people keep handing you new reference photos. A naive painter repaints the whole wall for each photo, layering slightly different versions on top of each other until it's muddy. ReMemSplat holds the new photo up to the existing wall, squints, and only paints the patches that are blank or clearly wrong.

**Mental picture.** You film your kitchen, then keep walking into the living room. Chunk 5 still shows part of the kitchen counter plus the first view of the couch. The counter renders fine from the old blobs, so its coverage is high and it gets no new seeds. The couch is blank, so nearly all the new seeds go there.

### 2. Remember the "notes" behind earlier pieces, and fetch the relevant ones

**What it is.** Every bundle of blobs comes from a **token**, a compact list of numbers summarizing what the network understood about that patch of the scene. ReMemSplat keeps every token from every earlier chunk in a **token memory**. When building new blobs, it retrieves the old tokens most relevant to the current frames and lets the new seeds consult them. This is the "token memory retrieval" in the title.

**How it works.**

1. For each stored token, count how many of the current frames its blobs show up in. Tokens visible in many current frames are the most relevant.
2. Take the top scorers (a fixed number, like a search engine returning the top results).
3. Attach to each retrieved token the exact parameters of its blobs (position, size, color), so the new network sees both "what I understood" and "what I actually built."
4. When the decoder refines the new seeds, they can pay attention to these memory tokens. The memory tokens are read-only: they inform the new pieces but aren't changed in this step.

**Analogy.** A contractor finishing a renovation started by an earlier crew. Instead of guessing, they pull the earlier crew's notes for this specific room ("load-bearing wall here, wiring runs there") so their new work lines up with the old work.

**How much it matters.** Honestly, a little on its own: the paper says it "slightly improves all metrics," because it mostly helps the small poorly reconstructed regions. Its bigger job is in idea 3, where retrieval is what keeps the refiner from running out of memory.

### 3. Let new footage repair old pieces, but only the ones it touches

**What it is.** A **streaming token refiner** that, after each chunk, adjusts both the new blobs and the old blobs that the new frames can see, so that neither ruins the other. This is how the model fixes interference and how it can update a scene when something changes.

**How it works.**

1. Retrieve the existing tokens whose blobs actually contribute pixels to the current frames (above a threshold). Everything else in the scene is frozen.
2. Render error maps twice: once without the new blobs and once with them. The difference shows exactly where the new blobs helped and where they hurt. The refiner also checks a few randomly chosen frames from earlier chunks, so it notices if new blobs are wrecking old views.
3. Tag each token as "new" or "existing" (a learned label called a **type embedding**) so the refiner knows which is which.
4. A **Point Transformer** (a transformer designed for points scattered in 3D space) looks at these tokens, their positions and the error features, and predicts small corrections to each.
5. Re-render, and repeat a few times.

Because only touched tokens are refined, the cost grows with how much is new, not with the size of the whole scene.

**Analogy.** A museum restorer working room by room. When a new section is added, they don't re-restore the entire building; they fix the new wall and any old paintings that the new lighting now shows are off.

**Mental picture of the payoff.** On Day 0 you scan an office with a chair in the corner. On Day 1 the chair is gone. A streaming model that can only add blobs leaves a ghost chair floating there forever. ReMemSplat's refiner sees that the old chair blobs now contradict the new frames and fades them out.

### How it learns to do this

Training (on the DL3DV dataset of real scenes, 100,000 steps on 4 H100 GPUs) uses three rules worth knowing. New blobs are graded only on regions the old scene got wrong or didn't cover, so they learn to fill gaps rather than duplicate. New blobs are penalized for showing up where the scene was already fine. And the combined scene is graded as a whole, so new and old blobs learn to line up. One technical wrinkle: k-means isn't something a network can learn through directly, so they make each blob's opacity depend on its coverage weight, which lets the training signal reach the coverage network anyway.

### Walkthrough: one chunk arriving

1. Frames 97 to 120 of a long hallway video arrive with their camera positions.
2. The model renders its current scene from those 24 viewpoints. The first half of the hallway looks right. A doorway on the left, newly in view, is a dark hole. A bit of ceiling looks smeared.
3. The coverage map is high on the walls, low on the doorway and medium-low on the ceiling smear.
4. Weighted k-means puts most new seeds in the doorway and a few on the ceiling. The walls get none.
5. The seeds consult the top retrieved memory tokens (the nearby wall and ceiling pieces) so the new doorway lines up with the existing wall.
6. New blobs are decoded and added to the scene.
7. The refiner pulls in the existing ceiling and wall tokens visible in these frames, plus checks a few old frames. It nudges the smeared ceiling blobs into place and slightly trims a new blob that was poking in front of the wall in an earlier view.
8. Total time for this chunk: about one to one and a half seconds on an H100.

## What they showed

**The scoreboard.** The main measure is **PSNR** (peak signal-to-noise ratio): render the scene from a camera position the model never saw, compare to the real photo, and score how close it is. Higher is better, and it's logarithmic: each 3 points means roughly half the pixel error. They also count the number of Gaussians (#G), since fewer means smaller files and faster rendering. They held out every third frame as a test view.

**Long sequences: the headline.** On TartanAir (simulated environments with long camera paths), as the number of input frames grew:

| Frames in | ReMemSplat PSNR | Its Gaussians | Best rival |
| --- | --- | --- | --- |
| 128 | 26.66 | 0.8 million | tttLRM 23.45 with 11.2 million |
| 256 | 25.34 | 1.4 million | TokenGS (offline) 21.73 |
| 512 | 23.80 | 2.4 million | TokenGS (offline) 19.65 |
| All 2,803 | 24.37 | 2.9 million | ReCoSplat 18.27 with 35.5 million |

At the full length, every offline model ran out of memory, and the only streaming rivals that survived scored about 6 points lower while using 12 times more Gaussians (ReCoSplat) or capped their Gaussians so tightly that quality collapsed (S2Tok, 14.85). Notice that rivals get much worse as the video gets longer (tttLRM falls from 23.45 to 13.62 between 128 and 512 frames), while ReMemSplat barely moves. That stability is the point of the paper.

**Real places, no retraining.** It was trained only on DL3DV, then tested cold on other datasets. On ScanNet (real indoor rooms, about 1,800 frames) it scored 21.84 versus 17.65 for ReCoSplat, with 4.5 million Gaussians versus 46.4 million. On Oxford-Spires (Oxford college buildings) it scored 22.70 versus 18.43 for the next best. Overall it used about 0.44 times as many Gaussians as ZipSplat, the offline model it's built on, while beating it.

**Each idea earns its place.** On TartanAir with 256 frames: the offline ZipSplat baseline scored 19.38. Naively running ZipSplat chunk by chunk scored 15.88 (worse, because of duplication and interference). Adding the "only build where needed" spatial memory jumped to 22.75, already beating offline. Adding token retrieval and the refiner brought it to 25.34. So the biggest gains came from idea 1 and idea 3.

**Old views stay good.** In a chart tracking how views from early chunks hold up as more chunks are added, rivals steadily degrade. ReMemSplat's early views stay stable and sometimes improve, because later chunks can fix earlier mistakes.

**Scenes that change.** On the CL-Splats benchmark (scan a room on "Day 0," move objects, rescan on "Day 1"), ReMemSplat scored 28.36 on Day 1 versus 23.21 for the best feed-forward rival. Slow per-scene optimization methods were close: GaME scored 27.90 on Day 1, and MonoGS actually beat ReMemSplat on Day 0 (29.85 versus 27.78). So the claim is "competitive with hours of optimization, in seconds," not "better than everything."

**Why it's convincing.** The gains are large (several PSNR points, which is a big visible difference), hold across five datasets it wasn't tuned on, and come with an ablation that shows each part's contribution. The Gaussian counts make the efficiency story concrete.

## Limitations

- **It needs to know where the camera was.** The paper feeds in camera positions (ground truth in the experiments). On a phone, ARKit or ARCore can supply these, but they're noisier than ground truth, and the paper doesn't test with them.
- **Static scenes only, within a chunk.** It can handle "the chair moved between visits," but not a person walking through the shot. Moving things get smeared or leave traces. The authors say so directly.
- **Low resolution.** Test images are resized so the short side is 252 pixels. That's far below what a phone captures, and fine detail suffers.
- **Big hardware.** About one to one and a half seconds per 24-frame chunk on an H100 data center GPU. Nothing here runs on a phone yet.
- **Memory still grows.** Slower than rivals, because it grows with the size of the space rather than the number of frames, but it isn't constant. A building-sized scan will eventually hit limits.
- **Appearance, not measurement.** The score is "does it look right from a new angle," not "are the walls in exactly the right place in centimeters." Gaussian splats are fuzzy by nature.
- **Very new.** Posted two days ago with no independent replication yet. The project page links a GitHub repository, but I couldn't check from here whether code or weights are actually posted.

## Where this is today

### How it IS used

- **Gaussian splatting is a mainstream capture format.** Phone apps like **Polycam**, **KIRI Engine** and Niantic's **Scaniverse** capture splats; a July 2026 roundup describes Scaniverse as offering free, unlimited, on-device splat processing with most captures finishing in under 90 seconds. These rely on the Day 20 idea; I couldn't verify which of them use feed-forward models versus fast optimization under the hood.
- **Headset room capture exists, but it's slow.** Meta's **Horizon Hyperscape Capture** (beta, Quest 3 and 3S) has you walk a room, then uploads to Meta's servers, where processing can take up to 8 hours. That's exactly the per-scene optimization bottleneck feed-forward streaming aims to remove.
- **Splats are now a standard file type.** The Khronos Group's **KHR_gaussian_splatting** extension for glTF (the "JPEG of 3D") was announced as a release candidate in February 2026 and, per Radiance Fields' tracking of the glTF registry, marked ratified on September 3, 2026. CesiumJS, Babylon.js and PlayCanvas support it. Scans from models like this one have a standard place to land.
- **The backbone is open.** ReMemSplat is built on ByteDance Seed's **Depth Anything 3**, whose larger models can predict Gaussians directly and which ships a DA3-Streaming mode for long videos. Note the licensing: the Gaussian-capable large models are non-commercial (CC BY-NC 4.0), while the smaller models are Apache 2.0.
- **Feed-forward streaming splatting itself** is still a research area. ReCoSplat, tttLRM, S2Tok and others are all 2026 papers. I found no shipping product that I can confirm uses this approach.

### How it ISN'T used

- **Per-pixel streaming splats** (predict blobs for every pixel of every chunk and merge them) are what this paper argues against. They're simpler but bloat and drift on long captures.
- **Hand-tuned SLAM thresholds.** Earlier splatting SLAM systems (SplaTAM, Gaussian-SLAM) added blobs where opacity fell below a fixed cutoff and optimized every frame, often with depth sensors. ReMemSplat learns where to add instead of using fixed thresholds, and skips the per-frame optimization.
- **NeRF for consumer capture** has largely given way to splats in capture apps, because splats render in real time. Luma AI, which made its name on free radiance field capture, now leads with its Dream Machine video generator.

### Lineage

NeRF (2020, learn a scene, slow to render) -> 3D Gaussian Splatting (2023, fast blobs, slow per-scene optimization) -> feed-forward splatting (2024 to 2026, blobs in one pass, but all photos at once) -> streaming feed-forward splatting (2026, chunk by chunk, but duplicates and drifts) -> ReMemSplat: streaming that checks memory, adds only what's new and repairs what it touches -> what scanning apps and headsets will want for instant, updatable room captures.

## Why it matters for Brendan

**Standard Physics.** This is the most direct connection in weeks. Your user walks through a space with a phone; that's a long, chunked video stream with camera positions from ARKit, which is exactly this paper's input. Three lessons transfer. First, the "only build where needed" idea is what makes a long walk-through of a whole building feasible instead of a single room. Second, the Day 0 / Day 1 result is a product feature: rescan after a renovation or after furniture moves, and update only what changed, which fits re-inspection for ADA compliance. Third, the limitation matters: splats are built to look right, not to measure right. An ADA check needs real distances (door width, ramp slope, turning radius), so you'd pair a splat for the visual record with a metric geometry source like ARKit's LiDAR mesh or a depth model like Depth Pro 2 (Day 59). The splat shows the inspector what you saw; the measurements come from geometry.

**Amelia and your memory startups.** The memory design here is a clean pattern outside 3D. Before writing a new memory, check what you already have ("render the old scene"). Only write what's new or wrong. Retrieve just the relevant old memories when processing something new. And let new evidence revise old memories it contradicts, but only the ones it touches. That's a good blueprint for per-person conversation memory that doesn't bloat with duplicates or leave "ghost chairs," stale facts that are no longer true.

## Key terms

- **Gaussian splat**: a 3D scene stored as many small, soft, colored, semi-transparent blobs that can be rendered from any angle in real time.
- **Feed-forward reconstruction**: a trained network that produces the 3D scene in one pass from new photos, instead of optimizing each scene from scratch.
- **Streaming reconstruction**: processing video in chunks as it arrives and growing the scene, instead of loading every frame at once.
- **Coverage map**: a per-pixel score of how well the existing scene already explains a new frame, built from an opacity map and an error map.
- **Query token**: a seed in the network that grows into a small bundle of Gaussians; choosing where to plant seeds controls where geometry is added.
- **Interference**: when blobs from one chunk float in front of correct surfaces and ruin views from other chunks.

## If you only have 10 more minutes

Read the Introduction and look closely at Figure 2: it shows the two problems (duplicate blobs and interference) in one picture, and the rest of the paper is the fix. Then read Section 3.3 on the spatial memory, which is the biggest single idea, and look at Figure 7, the chart of early views holding steady while rivals degrade. If you have time left, Section 4.2's "Continual Scene Update" with Figure 5 shows the ghost-object fix. Skip the loss equations in Section 3.5 and the dataset protocol in Appendix B.

## One question to think about

ReMemSplat decides what to keep, what to add and what to overwrite by comparing its memory to new evidence. For a scan someone relies on (an accessibility report, an insurance claim, a property record), should old versions ever be overwritten, or should the system keep every Day 0 alongside every Day 1, so a person can see what changed and when?

## Sources

- [Feed-Forward Long Sequence Streaming 3D Gaussian Splatting with Token Memory Retrieval (arXiv 2612.17335)](https://arxiv.org/abs/2612.17335)
- [Full paper, HTML version](https://arxiv.org/html/2612.17335)
- [ReMemSplat project page](https://cvlab-kaist.github.io/ReMemSplat/)
- [Hugging Face Daily Papers, December 11, 2026](https://huggingface.co/papers)
- [Radiance Fields: Luma AI alternatives, 5 Gaussian splatting capture apps (July 2026)](https://radiancefields.com/luma-ai-alternatives)
- [Meta: Horizon Hyperscape Capture (Beta) getting started and best practices](https://www.meta.com/help/quest/1088536553019177/)
- [Architosh: The Khronos Group announces glTF Gaussian splatting standard (February 2026)](https://architosh.com/2026/02/the-khronos-group-announces-gltf-gaussian-splatting-standard/)
- [Radiance Fields: The Khronos Group platform page (ratification status)](https://radiancefields.com/platforms/the-khronos-group)
- [Depth Anything 3 README (ByteDance Seed)](https://raw.githubusercontent.com/ByteDance-Seed/Depth-Anything-3/main/README.md)
