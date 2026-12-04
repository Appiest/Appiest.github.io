---
day: 71
title: "Seoul World Model 2: Agentic Simulation of a Real City from Ground to Sky"
short_title: "Seoul World Model 2 (ask \"what if\" about a real city and watch it play out)"
authors: "Geon Yeong Park, Gayoung Lee, Jungho Lee, Minhyeok Heo, Minkyung Kwon, Hyunwook Choi, Junho Kim, Jong Chul Ye, Sujung Kim, Jin-Hwa Kim (KAIST AI, NAVER AI Lab, NAVER LABS, Seoul National University)"
year: 2026
link: "https://arxiv.org/abs/2612.05086"
track: "Frontier"
section: "Frontier"
tldr: "You type a question like \"what if 100 mm of rain an hour hits this Seoul neighborhood?\", and an AI agent looks up the real terrain and buildings, does the physics math, picks a camera path from street level to the sky, edits real photos into rough \"before, during, after\" drafts, and hands them to a video model that fills in the motion, raising the share of scenarios it renders correctly from about 32% to 83%."
---

# Day 71: Seoul World Model 2: Agentic Simulation of a Real City from Ground to Sky

Geon Yeong Park, Gayoung Lee, Jungho Lee, Minhyeok Heo, Minkyung Kwon, Hyunwook Choi, Junho Kim, Jong Chul Ye, Sujung Kim and Jin-Hwa Kim. KAIST AI, NAVER AI Lab, NAVER LABS and Seoul National University's AI institute. Submitted December 3, 2026, and among the top five papers on Hugging Face Daily Papers on December 4 at the time of writing. [Read the paper](https://arxiv.org/abs/2612.05086). Project page: [seoul-world-model-2.github.io](https://seoul-world-model-2.github.io/). Track: Frontier.

A note on how this brief was made: I read the full paper text, including its appendix. Numbers below are the ones the paper reports.

## TL;DR

Video AIs can render beautiful cities, but they usually invent them, and if you ask "what if this street floods?" they ignore you or flood the wrong place. Seoul World Model 2 puts an AI agent in front of a real-city video model: the agent figures out what the scenario actually means at that spot (using real maps, building records and simple physics), decides where and how high to put the camera, paints rough "draft" frames of the event onto real photos, and only then lets the video model generate the footage.

## What it builds on

From the foundations track: **Diffusion (Day 12)** is how the video model makes its frames. **RAG (Day 14)** is the core trick of the whole Seoul World Model line: look things up first (here, real photos and city records), then generate. **ReAct (Day 18)** is the plan, act, check loop the agent runs. **The Transformer (Day 9)** is the backbone, and **NeRF (Day 13)** and **3D Gaussian Splatting (Day 20)** are the older way of rebuilding a real place in 3D that this paper sidesteps with video.

From the frontier track: **ATAS (Day 22)** gave video world models a memory of places; **FilmFlow (Day 32)** had an AI camera crew plan, shoot, review and reshoot, the same check-and-repair loop used here; **Coda-DaVinci (Day 61)** built a rough scene first and then filmed it, which is close in spirit to this paper's "draft first" idea; and **Depth Pro 2 (Day 59)** is the kind of depth estimation this system leans on to place things in 3D.

## The world before this paper

A **world model** is an AI that predicts what a place will look like next, given what's happening and how the camera moves. Recent video generators (Google's Genie 3, NVIDIA's Cosmos) turned world models into realistic, explorable video, but almost always of made-up places. In March 2026 the same NAVER and KAIST team released the first **Seoul World Model (SWM1)**, which fixed that by grounding the video in over a million real NAVER street-view photos: as the camera moves down a real Seoul street, the model pulls up the real photos taken nearby and uses them as anchors, so the buildings stay real instead of drifting into fantasy. That made SWM1 a good *renderer* of the real city. But it was a poor *simulator*. It could only see from street level. You had to hand it an exact camera path and a text prompt. And when you wrote "a tree falls across the road," the event often didn't appear at all, likely because the text said "fallen tree" while every real photo it was copying from showed a normal street, and the photos won.

## Core ideas

**Some terms first.**

- **Video world model**: an AI that generates video of a place as a camera moves through it, ideally keeping the place consistent.
- **Retrieval**: looking up stored data (here, photos and records near a GPS location) before generating.
- **Reference images**: the real photos the model is shown as anchors for what the scene should look like.
- **Agent**: an AI (here, a large language model such as Claude or Gemma) that plans, calls tools and checks results over several steps.
- **Panorama**: a 360-degree photo, like one street-view bubble.

### 1. An agent that turns a question into a plan

The new front end is an agent with five modules, run in order but allowed to skip, repeat or go back.

1. **Query understanding.** Reads your request ("What if heavy rain, 100 mm an hour, hits Namsan? Show the flood and estimate the damage.") and pulls out the place, the event, the numbers and the best viewpoint (here: aerial).
2. **Geographic grounding.** Looks up real data about the spot: terrain elevation, building footprints and heights, roads and map attributes. Then it runs small physics tools. For the flood, it works out which low-lying areas would fill with water. For smoke from a stadium fire, it uses a standard plume formula and the wind speed to decide whether smoke goes straight up or bends south. For a sunset, it computes the real sun angle. For fog, it uses a formula for how fast contrast fades with distance.
3. **Camera planning.** Picks a route through the street-view or aerial photo network that keeps the event in view and stays close to real reference photos.
4. **Simulation drafting** (the big idea, next section).
5. **Video generation.** Hands everything to the world model.

All modules write into one shared notebook the paper calls a **SceneState**: constraints, evidence, routes, chosen photos, drafts. If a later step fails, an earlier one can revise its part.

The agent can also just answer questions ("which building is tallest?") without making any video, or give you a tour ("fly me to the Han River in Mapo, what landmarks are around?"). For the Namsan flood it also reported numbers: about 2 square kilometers flood-prone, about 3,500 buildings at risk, about 1,750 with basements, and a rough upper-bound loss of 193 to 580 million dollars assuming about 0.7 m of water.

**Analogy.** Think of a film's location manager plus a VFX supervisor. Before anyone shoots, they check the real site's maps, figure out where the water would actually pool, pick the drone path, and mark up location photos showing exactly where the effects will go. The camera operator (the video model) then just has to shoot to the plan.

### 2. Simulation drafts: show the model, don't just tell it

This is the paper's key idea. Instead of describing the event only in words, the agent **edits the real reference photos** so they already show the event at a few key moments. These edited photos are **simulation drafts**.

Step by step, for "a typhoon uproots a roadside tree":

1. The agent builds one 3D event plan: which tree, where it falls, over what time stages.
2. It projects that plan into each reference photo, producing a guide (for example, an outline of where the fallen tree should lie in that view). Because every photo gets its guide from the same 3D plan, the tree falls the same way from every angle.
3. An off-the-shelf image editing AI follows the guide to produce Draft A (tree standing, bending), Draft B (tree falling), Draft C (tree across the road).
4. The agent also writes a **simulation caption**: a structured description, in JSON (a tidy labeled list), of what happens in each time segment ("0.0 to 2.4 s: the camera glides forward...").
5. Checkers inspect every draft: did the viewpoint drift, is the edit the right size and place, did the editor just copy the input? A vision model (Gemma 4) answers yes or no questions about the content. Failed drafts get re-edited with a narrower region or clearer instruction, and if the problem is upstream (the site isn't visible in any photo), the agent changes the plan or camera route instead.

Now the text and the pictures agree, so the conflict that broke SWM1 disappears. The drafts say *where* and *how big*; the caption says *what moves and when*; the video model supplies the in-between motion. The paper shows it isn't just blending keyframes: the generated tree actually bends, uproots and falls.

**Analogy.** It's a storyboard. A director who says "make it look like a flood" gets a random flood. A director who hands over three marked-up frames of the actual street at the start, middle and end gets the flood they meant.

### 3. One model from the sidewalk to 300 meters up

SWM1 only knew street level. Floods, smoke plumes and city-wide damage are best seen from the air, so SWM2 had to learn to fly. Three problems, three fixes.

**Not enough aerial video.** NAVER has aerial panoramas, but they're sparse single shots, not flights. So the team built an **interpolator**: a model that, given two distant aerial photos, their depth and the planned camera path, generates the frames in between as if a drone flew it. They added simulated drone flights (the open CARLA-AIR simulator) and flythroughs of Seoul's public 3D city model. They also rendered each flight looking forward, panning sideways and tilting down, so the model learns turning separately from moving (they call this **motion-view decoupling**).

**Street steps and sky steps are wildly different sizes.** A car camera moves maybe a meter between frames; a drone at altitude moves far more. If you feed raw distances, the model either ignores small motions or panics at big ones. The fix, **joint camera normalization**, squashes distances on a log scale: small street-level steps stay nearly as they are, big aerial steps get compressed, and an extra "height above ground" number tells the model which world it's in. Analogy: a map app that zooms its scale bar so a walk and a flight both fit on screen.

**Placing reference photos without perfect geometry.** SWM1 relied on "warping," physically reprojecting each reference photo into the target view using its estimated depth. That breaks when references are far away. SWM2 adds lighter signals that tell the model roughly where along the route each reference photo sits (by GPS) and which camera ray each patch of the photo lies on, so it can use a photo even when warping is unreliable.

The video model itself is built on **NVIDIA Cosmos 3** (the 16 billion parameter Nano version), an open model released in May 2026 that pairs a reasoning half with a video half. The team kept the reasoning half frozen, fine-tuned the video half on 24 H100 GPUs, then **distilled** it (trained a faster student to imitate it) into a version that makes each 12-frame chunk in 4 steps at about 17 frames per second on a single H100, generating long videos chunk by chunk.

## What they showed

**Better real-city video, street and sky.** On SWM1's street benchmarks (Busan and Ann Arbor, cities it wasn't trained on), SWM2 cut **FVD** (a standard score of how unrealistic generated video looks compared to real video; lower is better) from 511.8 to 372.2, a 27% improvement. On a new aerial benchmark of 20 flights, it cut camera error by 66% versus SWM1 and had the best realism scores of all the world models compared, including recent ones like Lyra 2.0 and SANA-WM. Rival models often drifted off the requested flight path or ignored the reference photos.

**Scenarios actually happen.** On 66 urban scenarios (collapses, landslides, explosions, floods, fog, snow), the share judged successful rose from **31.8% for SWM1 with a text prompt to 83.3% for SWM2** with drafts and captions. The world model was never trained on any disaster footage; the drafts carry the event.

**Both ingredients matter.** With neither draft nor caption, success was near zero but the original street was perfectly preserved (because nothing changed). Either one alone helped; together was best. A video editing model, Wan-Edit, kept the scene intact but rarely produced the event, a nice reminder that "looks unchanged" isn't the same as "did the job."

**Commercial models, even with help.** The team gave Google's Gemini Omni 1.2 Flash, Luma Ray3.2 and Alibaba's HappyHorse 1.1 the same agent-made drafts and captions. They mostly produced the event but drifted in viewpoint and motion continuity, possibly because real street-view photos are taken at different times and those models expect tidy, matching inputs.

**The pieces each earn their keep.** Removing joint camera normalization roughly doubled FVD on aerial video (312 to 632) and raised camera error by about half. The check-and-repair loop beat a one-pass version on every criterion an AI judge scored, most of all on keeping the surrounding scene intact.

## Limitations

- **Plausible is not the same as correct.** The authors say this plainly: their tests measure whether the event appears, whether the city is preserved and whether the video is consistent, not whether a real flood would actually spread that way. Sun angles are checkable; flood extent, damage and collapse dynamics are not, because they depend on drainage, structural condition and human response. The damage numbers are explicitly rough upper bounds.
- **AI grading AI.** Simulation success and many quality scores come from AI critics (Gemma 4, Gemini, tracking and feature models), not human experts or real historical events.
- **Stale data.** Photos and records age as buildings and roads change. Retrieval at generation time helps, since you can update the database without retraining.
- **Popping cars.** Vehicles sometimes appear or vanish abruptly, because street-view photos are spaced by distance, not time, so neighboring photos can be minutes apart.
- **Hard to reproduce.** The 1.26 million panoramas and the city 3D renderings came from NAVER's map service under research permission. Outside groups can't rebuild this for their own city without similar data.
- **Heavy compute.** Training used 24 H100s, and even the fast version needs a data-center GPU.

## Where this is today

### How it IS used

- **The first Seoul World Model is a published research system.** It appeared on arXiv in March 2026, and NAVER's August 2026 press release, which lists it among the team's accepted conference papers, names possible uses in map-based virtual exploration, digital twins, autonomous driving and robot simulation. It describes it as research, not a shipped product. SWM2 is one day old and is also research.
- **NAVER already sells city digital twins.** A **digital twin** is a detailed, data-backed 3D copy of a real place used for planning and operations. In August 2026 Saudi Arabia's Digital Government Authority adopted NAVER's cloud digital twin platform as the national standard for local governments, after NAVER built systems for Mecca, Medina and Jeddah covering over 920,000 buildings. That's the business SWM2 could plug into, though no report says it does today.
- **The backbone is widely used.** NVIDIA's Cosmos 3, launched May 31, 2026, is an open model used by robotics companies (Agile Robots, Doosan Robotics, LG, Samsung, Skild AI), Li Auto for self-driving, and video AI companies such as Runway, LTX and Black Forest Labs in NVIDIA's Cosmos Coalition, mainly for generating synthetic training video. SWM2 is an example of a lab customizing it for one real city.
- **Interactive world models reached consumers, but for imaginary places.** Google's Project Genie, built on Genie 3, opened to US Google AI Ultra subscribers in January 2026, letting people generate and explore worlds from text or images, with 60-second sessions and no promise of real-world physics or real locations.

### How it ISN'T used

- **Real disaster planning still uses physics models and forecasts, not generated video.** Google's urban flash flood model (March 2026) predicts flash-flood risk for cities up to 24 hours ahead using a forecasting network on weather and terrain data; it produces risk maps, not footage. Agencies trust hydraulic and statistical simulators because they can be validated. SWM2's own authors suggest future benchmarks should be checked against those simulators or real past events.
- **Pure "imagine the whole city" world models.** The SWM line is a reaction against video models that hallucinate everything beyond the first frame. For real places, retrieval-grounded generation is replacing that approach in research.
- **Text-only control of events.** SWM2's result (32% to 83%) is a strong argument that typing a scenario into a video model isn't enough; visual drafts are becoming the control channel.

### Lineage

NeRF and Gaussian splatting rebuild one real scene (2020 to 2023) -> video world models like Genie and Cosmos imagine whole worlds (2024 to 2026) -> SWM1 grounds video in a million real street photos (March 2026) -> SWM2 adds an agent, physics tools, edited drafts and the sky (December 2026) -> next, likely: "living" city digital twins you can ask what-if questions in plain language.

## Why it matters for Brendan

**Standard Physics.** Your app scans a space and checks it for ADA accessibility. SWM2's architecture is a clean template for the next step: measure the real geometry, compute the rule-based answer with ordinary math outside the AI (is this doorway wide enough, is this ramp too steep), and only then use generative AI to *show* the result, like a video of a wheelchair user's route with the problem spots marked, or a "what if we widened this door" preview drawn onto the real scan. The key lesson is the division of labor: the numbers come from measurement and code, and the generative model is only trusted to visualize a plan it has been handed, never to decide whether something is compliant. The paper's own limitation (plausible is not the same as correct) is exactly the line you'd want to hold.

**Filmmaking and generative video.** The simulation draft is, almost literally, a storyboard painted over real location photos, plus a shot list in JSON. If you're making a short with a flood, a fire or a collapse at a real place, this is what AI-assisted previs is turning into: describe the event, let an agent pick the drone path and mark up the frames, and get a grounded rough cut. It also tells you how to prompt any video model better today: give it marked-up keyframes and a timed description, not just a sentence.

**AR/XR.** Ground-to-sky consistency in one model, anchored to real GPS, is the kind of capability a location-based AR experience would want: look at a real street through glasses and see a believable "what if" overlaid. Today it needs a data-center GPU and a city's worth of photos, so treat it as a direction rather than something to build on yet.

## Key terms

- **World model**: an AI that predicts how a place will look as events happen and the camera moves, here as video.
- **Simulation draft**: real reference photos edited by the agent to show the event at a few key moments, used as visual instructions for the video model.
- **Multimodal RAG**: looking up several kinds of data (photos, terrain, building records, maps) before generating, so the output is grounded in facts.
- **FVD (Fréchet Video Distance)**: a standard score of how different generated video looks from real video; lower is better.
- **Digital twin**: a detailed, data-backed virtual copy of a real place used for planning, monitoring and simulation.
- **Distillation**: training a smaller or faster "student" model to imitate a slow "teacher," here to make video fast enough to stream.

## If you only have 10 more minutes

Open the **project page** and watch the agent walkthroughs (they show the plans and generated videos side by side). Then in the paper read **Figure 2** (the five modules on the Namsan flood example), **Section 3.2** (the agentic simulator and drafts) and **Figure 6d** (the falling tree, showing drafts versus generated motion). Read **Appendix H** for the honest limitations. Skip Section 3.3's architecture and distillation details and the big metrics table unless you care about video model engineering.

## One question to think about

A video of your neighborhood flooding, generated from real photos and real elevation data, will feel completely convincing to a city council or a homeowner, even though the paper's authors admit it shows what's *plausible*, not what's *correct*. If tools like this get used for planning or insurance, what should a generated "what if" video be required to show on screen, so people know which parts were measured, which were calculated, and which were imagined?

## Sources

- [Seoul World Model 2: Agentic Simulation of a Real City from Ground to Sky (arXiv 2612.05086)](https://arxiv.org/abs/2612.05086)
- [Seoul World Model 2 project page](https://seoul-world-model-2.github.io/)
- [Seoul World Model (SWM1) paper, arXiv 2603.15583](https://arxiv.org/abs/2603.15583)
- [The Decoder: Naver's Seoul World Model uses actual Street View data](https://the-decoder.com/navers-seoul-world-model-uses-actual-street-view-data-to-stop-ai-from-hallucinating-entire-cities/)
- [NAVER press release on ECCV 2026 papers, including Seoul World Model](https://navercorp.com/en/media/pressReleasesDetail?seq=10034622)
- [Korea Times: Naver wins Saudi approval for national digital twin platform](https://www.koreatimes.co.kr/business/tech-science/20260820/naver-wins-saudi-approval-for-national-digital-twin-platform)
- [NVIDIA launches Cosmos 3](https://nvidianews.nvidia.com/news/nvidia-launches-cosmos-3-the-open-frontier-foundation-model-for-physical-ai)
- [Google: Project Genie](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/project-genie/)
- [Google Research: Protecting cities with AI-driven flash flood forecasting](https://research.google/blog/protecting-cities-with-ai-driven-flash-flood-forecasting/)
