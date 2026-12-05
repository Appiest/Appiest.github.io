---
day: 72
title: "Agentic Geometric Perception"
short_title: "Agentic Geometric Perception (an AI writes a custom 3D-measuring program for every photo)"
authors: "Seokju Cho, Chan Hee Song, Abhishek Badki, Hang Su, Bowen Wen, Ryo Hachiuma, Byung-Kwan Lee, Siyi Chen, Valts Blukis, Chiao-An Yang, Sifei Liu, Stan Birchfield, Jan Kautz, Seungryong Kim, Yu-Chiang Frank Wang, Min-Hung Chen (NVIDIA, University of Michigan, Purdue University, KAIST)"
year: 2026
link: "https://arxiv.org/abs/2612.06322"
track: "Frontier"
section: "Frontier"
tldr: "Instead of running the same 3D vision model the same way on every photo or video, NVIDIA hands an off-the-shelf coding agent (Codex or Claude Code) a toolbox of existing vision models and lets it write a custom program for each input, and that simple change beats the best existing method in 15 of 16 benchmark settings, by up to 5.8 times on hard cases like glass and reflections."
---

# Day 72: Agentic Geometric Perception

Seokju Cho, Chan Hee Song, Abhishek Badki, Hang Su, Bowen Wen, Ryo Hachiuma, Byung-Kwan Lee, Siyi Chen, Valts Blukis, Chiao-An Yang, Sifei Liu, Stan Birchfield, Jan Kautz, Seungryong Kim, Yu-Chiang Frank Wang and Min-Hung Chen. NVIDIA, with the University of Michigan, Purdue University and KAIST. Submitted December 3, 2026, and the top-ranked paper on Hugging Face Daily Papers on December 4. [Read the paper](https://arxiv.org/abs/2612.06322). Project page: [agentic-geometric-perception.github.io](https://agentic-geometric-perception.github.io). Code: [NVlabs on GitHub](https://github.com/NVlabs/SpatialClaw/tree/main/agentic_geometric_perception). Track: Frontier.

A note on how this brief was made: I read the full paper text, including the appendix. Numbers below are the ones the paper reports. The paper names its language models GPT-6 Astra, Claude Opus 5.5, Gemini 4 Argon and Kimi K3.1, and I use those names as written.

## TL;DR

Every 3D vision tool today follows a recipe decided in advance: same model, same steps, every input. This paper lets an AI coding agent look at each photo or video, pick which vision models to call, write its own geometry code, check its own work, and change strategy when something looks wrong. With no special training and a deliberately bare-bones prompt, that agent beats the best published method in 15 of 16 test settings, and by huge margins on the weird cases (glass, raindrops on the lens, photos with nothing in common) where fixed recipes quietly fail.

## What it builds on

From the foundations track: **Chain-of-Thought (Day 17)** showed that letting a model "think longer" at answer time makes it smarter; this paper spends that extra thinking on vision. **ReAct (Day 18)** is the try, observe, adjust loop the agent runs. **NeRF (Day 13)** and **3D Gaussian Splatting (Day 20)** are among the tasks being tested (making new views of a scene), and the **Transformer (Day 9)** is the backbone of every tool in the box.

From the frontier track: **π^4 (Day 57)** and **Depth Pro 2 (Day 59)** are exactly the kind of one-shot 3D models this paper treats as tools rather than final answers. **ForceHarness (Day 60)** wrapped a frozen model in tools to give it a sense of touch; this does the same for 3D sight. **Freehand (Day 70)** argued that the best agent setup is the one that decides the least, and this paper is a clean test of that idea: the prompt contains no strategy at all. **3DCodeVerse (Day 26)** used code to build 3D worlds; here code is used to *measure* them.

## The world before this paper

**Geometric perception** means recovering 3D facts from 2D pictures: how far away is that wall, which way did the camera turn, where did this point on a car move to in the next frame, exactly how is this object oriented in space. It powers robots, self-driving cars, AR headsets and visual effects. Over the last two years the field moved to big **feed-forward** models such as VGGT (Oxford and Meta) and MoGe (Microsoft), which take images in and spit out 3D in one fast pass. The older alternative, **test-time optimization**, tweaks numbers for each input until they best fit a formula decided ahead of time (this is how classic structure-from-motion and SLAM work). Both share a hidden weakness: the procedure is fixed. If an input breaks the procedure's assumptions (a glass door, a lens covered in rain, two photos that share almost no visible content), the model doesn't know it failed. It just confidently returns a wrong answer, and nothing in the pipeline can decide "this isn't working, let me try a different kind of evidence."

## Core ideas

**Some terms first.**

- **Inference procedure**: the exact sequence of steps a system follows to turn an input into an answer.
- **Feed-forward model**: a neural network that produces its answer in a single pass, with no checking or revising.
- **Coding agent**: an AI (here, Codex or Claude Code) that writes code, runs it, looks at the results and keeps going until it's done.
- **Tool**: an existing program the agent can call, here mostly published vision models.
- **Test-time compute**: extra computation spent while answering a specific question, instead of during training.

### 1. Search over the recipe, not just the numbers

The paper's central move is a reframing. Old approaches ask: "Given my fixed recipe, what are the best numbers?" This paper asks: "For *this particular* photo, what's the best recipe?"

Concretely, the agent's output is a **program written for one input**. For an input x, it writes some code, runs it, looks at what came back (numbers, plots, images it rendered), and decides the next bit of code. The final program is just the record of everything it ran before it committed to an answer. Two things become flexible that used to be locked:

1. **Which evidence to use.** It can call any tool, combine several, transform the image (brighten it, crop it, mask out a moving person), or ignore a tool's output entirely.
2. **How to tell if an answer is right.** Instead of one fixed scoring formula, it picks a check that makes sense for this input: do two independent tools agree, does the geometry hang together, or does a rendering of my guess actually line up with the photo?

**Analogy.** A fixed pipeline is a vending machine: same button, same snack, even when the coil is jammed. This agent is a good handyman who arrives with a toolbox: looks at the job, picks tools, tries something, steps back to check if it's level, and switches approach if the first one didn't hold.

### 2. A deliberately minimal setup

To prove the *idea* works, rather than clever prompt engineering, the authors kept the harness (the environment around the agent) as plain as possible, and the same across all 12 tasks.

1. **Fresh sealed box per input.** Each photo or video gets its own isolated container with one high-end GPU, no internet and web search disabled, so the agent can't look anything up or peek at answers.
2. **A short task description.** It says what the input is, what format the answer must be in, how it will be scored, which tools exist and the time budget. It contains no examples and no hints about strategy, beyond telling the agent to do its best.
3. **A shared toolbox.** About a dozen published models: VGGT-Ω for multi-view 3D, MoGe-3 for single-image geometry, GeoCalib for camera calibration, DPV-SLAM for camera tracking, CoTracker3 and AllTracker for following points, FoundationStereo for stereo depth, LightGlue for matching features, SAM 3 for cutting out objects, SAM 3D Body for human bodies, MediaPipe for hands, plus Blender for rendering, COLMAP and normal Python science libraries.
4. **A time limit.** 60 minutes for image tasks, 90 for video, three hours for the slowest tasks. When time runs out, whatever answer the agent has saved is scored.

### Walkthrough: the glass bus shelter

This is one of the paper's showcase examples (Figure 3), and it shows the whole idea in four steps.

1. **The input.** Two photos from a stereo camera (two lenses side by side, like eyes), taken through the glass panes of a bus shelter. The task: say how far away every pixel is.
2. **What fixed tools do.** The stereo model looks straight through the glass and reports the depth of the street *behind* it. To a measuring system, the glass doesn't exist. The best existing method is off by about 21 pixels on average.
3. **What the agent does.** It notices the problem, cuts out the glass panes with a segmentation model, and measures the metal frame edges that hold the glass. Frames are solid, so stereo matching works on them.
4. **The answer.** It fits flat surfaces to those frame edges and fills each pane with its fitted surface. Error drops from 21.2 pixels to 0.16.

Nobody told it "glass is held in frames." It reasoned that out for this one photo. The same pattern repeats elsewhere: two photos of a site with almost nothing in common, where the best model was 66 degrees off, so the agent used the crosses on two roofs and the direction a sundial wall faces to get within 2.8 degrees. A golf club in a dark head-camera image, where every existing tool scored zero: the agent brightened the image and projected the club's 3D model onto it to check its guess.

### 3. Mixing tools built for other jobs

When the authors counted which tools the agent called (Figure 7), it constantly borrowed tools meant for *different* tasks and glued them together with classic geometry it wrote itself. It used a camera-calibration model in almost every relative-rotation and depth session, a stereo model in every view-synthesis session, a point tracker in over half the optical-flow sessions, and a hand-landmark model when tracking points in first-person video. Every camera-tracking session included textbook techniques it coded on the spot (bundle adjustment, RANSAC, PnP).

For single-image depth, it solved the "how big is anything?" problem by finding **objects of standard size** in the photo and using them as a ruler.

**Why it matters.** Research has carved 3D vision into separate tasks, each with its own model. The agent ignores those borders. The authors suggest that the recipes it discovers could guide how future models are designed.

## What they showed

**Headline.** Across 12 tasks and 16 benchmark settings, chosen on purpose because existing methods still do poorly on them:

- **Claude Code with Claude Opus 5.5** beat the strongest existing method in **all 16**.
- **Codex with GPT-6 Astra** won **15 of 16**, and was usually the most accurate overall.
- **Gemini 4 Argon** won 14. The open-weight **Kimi K3.1** won only 5, so the approach depends heavily on how strong the underlying model's reasoning is.

**Biggest wins** (GPT-6 Astra) were on transparent and reflective objects: optical flow error fell from 12.77 to 2.21 pixels (**5.8 times better**) and stereo error from 4.29 to 0.87 (4.9 times). Object pose without bounding boxes doubled (34.4 to 70.8). Estimating a zooming camera's focal length went from 41.3% to 68.3% correct. Camera-tracking error fell from 22.8 to 13.5 cm. Gains in making new views of a scene were small but real (about 1 dB).

**It isn't just picking the best tool.** They built an "oracle": for every single sample, cheat with the true answer and choose whichever of the top three existing methods did best. The agent still beat that cheating oracle in 12 of 15 settings. So it's producing answers no existing tool produced.

**It isn't just a better fixed recipe.** They let the agent write one program per task from ten examples, then froze it and ran it on new inputs. That frozen program beat existing methods in 11 of 15 settings (a nice result on its own), but the adapt-per-input agent beat the frozen program in 13 of 15. The adapting is what matters most.

**It isn't just the language model.** Asked to answer directly from the images with no tools and no code, GPT-6 Astra lost to existing methods on 6 of 7 tasks it could try. But with code and *no* vision models at all, just math libraries, the agent still beat existing methods almost everywhere. The vision tools add more on top, enormously for human motion (error tripled without the body model).

**Effort helps but isn't required.** Even at the lowest reasoning setting, the agent beat existing methods on nearly every benchmark.

## Limitations

- **It's slow and expensive.** Existing methods take a fraction of a second to a few seconds per sample. The agent takes minutes to tens of minutes (median around 7 to 50 minutes depending on task) and reads roughly 1 to 8 million tokens per sample, on a dedicated top-end GPU. Not real-time, not on a phone.
- **It can only fix what it can check.** On single-image depth, the agent barely helped (and with GPT-6 Astra got slightly worse on one benchmark). One image gives few independent clues, so it rescaled answers that were already correct. All five failure cases shown in the appendix share this root: the agent trusted a check that looked convincing but didn't actually measure correctness (for example, a scene that "looked" more square but had the wrong overall scale).
- **Small test sets.** Every sample needs a full agent session, so large benchmarks were tested on subsets (often 30 to 100 samples). Results are strong and consistent, but the margins on each benchmark come with real uncertainty.
- **Depends on frontier, closed models.** The open-weight model fell well short, so for now this works best with the most expensive proprietary models.
- **Brand new.** Posted December 3, 2026, not yet peer reviewed, and no one outside NVIDIA has reproduced it yet.

## Where this is today

### How it IS used

- **The method itself is days old.** The code is public on NVIDIA's GitHub under the SpatialClaw project. I found no products using it yet, and the authors themselves position it as a research tool, not something to ship as-is.
- **Its most realistic near-term use is as a teacher.** The authors suggest running the agent offline on hard images to produce very accurate answers ("pseudo-labels"), then training fast models on them. That teacher-student pattern is already standard: Depth Anything V2, one of the most widely used depth models, was trained by having a big teacher label 62 million real images for a smaller student. An agent is a new, slower, smarter teacher.
- **Every ingredient is in real use.** VGGT (CVPR 2025 best paper) is a go-to open model for turning photos into 3D, and NVIDIA's own VGG-T³ (CVPR 2026) makes that kind of reconstruction scale to thousands of photos. FoundationStereo, one of the tools here, ships in NVIDIA's Isaac ROS robotics software for robot depth sensing. The agents are the same Codex and Claude Code developers use daily.
- **Sibling work.** NVIDIA's SpatialClaw (NeurIPS 2026) uses a similar agent setup to answer spatial *questions* in words. This paper goes further by producing precise numbers: poses, depths, tracks.

### How it ISN'T used

- **Not replacing fast models.** The authors are explicit: for routine inputs, feed-forward models stay the right choice. Apple's RoomPlan, which turns an iPhone LiDAR scan into a measured floor plan in real time, is a fixed pipeline, and that's still what consumer scanning looks like.
- **Pick-the-best-expert routers look outdated.** Several recent systems train a router to choose among frozen depth or pose models. The paper shows such selection is capped by the oracle, which the agent beats, so composing tools freely seems to beat choosing among them.
- **Older "visual programming"** (VisProg in 2022, ViperGPT in 2023) had a language model write one program calling vision tools to answer questions about images. It mostly produced text answers and ran each program once. This paper's agent runs, looks, and revises many times, and outputs precise geometry.

### Lineage

Hand-built geometry pipelines (structure-from-motion, SLAM) -> one-shot 3D foundation models (VGGT, MoGe, Depth Pro) -> VisProg and ViperGPT (language models writing code around vision tools) -> **an agent that writes, tests and revises a 3D program for each input (this paper)** -> likely next: agent answers used to train faster models, and hybrid systems that only call the agent when a fast model looks unsure.

## Why it matters for Brendan

**Standard Physics.** This is the most direct connection in weeks. Your product scans a space with a phone and checks it against ADA rules, which means you need trustworthy *measurements* (door widths, ramp slopes, counter heights, turning space), not just a pretty 3D model. Three ideas transfer straight over. First, the hard cases this paper attacks are exactly what trips up phone scans of real buildings: glass doors and storefronts, mirrors, shiny floors, cluttered rooms. Second, the agent's trick of setting scale from **objects of standard size** is a real technique you could use as a cross-check on LiDAR (electrical outlet plates, standard door hardware, a sheet of paper). Third, the authors' proposed hybrid is a sensible product architecture: run the fast on-device pipeline for every room, and when a check fails (two measurements disagree, a glass surface is detected, a doorway sits right at the legal limit), send that one room to a slower agentic pass in the cloud before you issue a compliance verdict. The paper's main warning matters most for you: the agent fails when it can't verify its answer. An accessibility report has legal weight, so you'd want every measurement to say which evidence it came from and how it was checked.

**Filmmaking and VFX.** Several of these tasks are, in film language, **matchmoving**: recovering exactly how the real camera moved, and what its lens was doing, so CG can be added to live footage. The paper's camera-intrinsics test uses videos where the focal length changes (zooms), a classic matchmove headache, and the agent improved accuracy from 41% to 68%. Its dynamic view synthesis tests (new camera angles of a moving scene) also connect to your interest in generative video. A tool that spends ten minutes per shot to nail a camera solve is slow for a chatbot but fast for a VFX pipeline.

**Robotics and XR.** Robots and AR headsets need exactly these outputs (where am I, where is that object, how is it oriented). The realistic path is the teacher idea: agents label the hard cases offline, and the fast models on the device get better.

## Key terms

- **Geometric perception**: recovering 3D shape, distance and motion from 2D images or video.
- **Feed-forward model**: a network that answers in one fast pass, with no checking or revision.
- **Test-time optimization**: fitting numbers to each input by minimizing an error formula chosen in advance.
- **Test-time compute**: spending extra computation while answering a specific input, rather than during training.
- **Oracle**: an unfair baseline that uses the true answer to pick the best option per sample, used to show an upper limit for "just choose a tool."
- **Pseudo-label**: an answer produced by a strong but slow system, used as training data for a faster model.

## If you only have 10 more minutes

Look at the **project page** first; its diagrams and results table are clearer than the PDF. Then in the paper read **Figure 3** (four agent sessions: glass shelter, roof crosses, raindrop, golf club; this is the whole idea in pictures), **Section 3.1** (one page explaining the recipe-search framing) and **Finding 2 in Section 5** (when the agent's self-checks work and when they don't). Skip the giant results tables in Appendix E and the per-benchmark protocol details in Appendix B.

## One question to think about

The agent beat every existing tool on glass and reflections, but on single-image depth it "fixed" answers that were already right, because it had no reliable way to check itself. If you deploy an agent like this where the answer matters (an accessibility verdict, a robot's grip, a VFX camera solve), how would you design the *checks* so that the system knows the difference between "I verified this" and "this looks plausible to me," and how would you show that difference to the person relying on the answer?

## Sources

- [Agentic Geometric Perception (arXiv 2612.06322)](https://arxiv.org/abs/2612.06322)
- [Agentic Geometric Perception project page](https://agentic-geometric-perception.github.io)
- [Agentic Geometric Perception on Hugging Face Daily Papers](https://huggingface.co/papers/2612.06322)
- [Hugging Face Daily Papers ranking for December 4, 2026 (Trendoday)](https://trendoday.com/hugging-face/papers/2026/12/04)
- [Code: NVlabs SpatialClaw repository, agentic_geometric_perception](https://github.com/NVlabs/SpatialClaw/tree/main/agentic_geometric_perception)
- [SpatialClaw: Rethinking Action Interface for Agentic Spatial Reasoning (NVIDIA Research)](https://research.nvidia.com/publication/2026-12_spatialclaw-rethinking-action-interface-agentic-spatial-reasoning)
- [VGGT: Visual Geometry Grounded Transformer project page](https://vgg-t.github.io)
- [VGG-T³: Offline Feed-Forward 3D Reconstruction at Scale (NVIDIA Research)](https://research.nvidia.com/labs/dvl/projects/vgg-ttt)
- [FoundationStereo in NVIDIA Isaac ROS](https://nvidia-isaac-ros.github.io/concepts/stereo_depth/foundationstereo/index.html)
- [Depth Anything V2 (arXiv 2406.09414)](https://arxiv.org/abs/2406.09414)
- [Apple RoomPlan](https://developer.apple.com/augmented-reality/roomplan)
- [Visual Programming (VisProg), arXiv 2211.11559](https://arxiv.org/pdf/2211.11559)
- [ViperGPT: Visual Inference via Python Execution for Reasoning (arXiv 2303.08128)](https://arxiv.org/abs/2303.08128)
