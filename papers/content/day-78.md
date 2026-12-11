---
day: 78
title: "pix2mem-agent: Learning to Write Contextualized Visual Memories for Personal AI Agents"
short_title: "pix2mem-agent (an AI that rereads your camera roll and writes down what each photo means to you)"
authors: "Thao Nguyen, Viet Nguyen, Krishna Kumar Singh, Eli Shechtman, Alexei A. Efros, Yong Jae Lee, Yuheng Li"
year: 2026
link: "https://arxiv.org/abs/2612.15489"
track: "Frontier"
section: "Frontier"
tldr: "Instead of captioning each photo on its own, a small AI agent is trained to explore the rest of your camera roll and rewrite each caption with the story around it (whose dog, which trip, why it matters), and those richer memories make a separate assistant answer questions about your life about 12% better while reading less."
---

# Day 78: pix2mem-agent: Learning to Write Contextualized Visual Memories for Personal AI Agents

Thao Nguyen, Viet Nguyen, Krishna Kumar Singh, Eli Shechtman, Alexei A. Efros, Yong Jae Lee and Yuheng Li, from Adobe Research, the University of Wisconsin-Madison, Johns Hopkins University and UC Berkeley. Posted to arXiv on December 9, 2026, alongside a companion paper from the same team, "Learning to Reason over Long-Horizon Personal Visual Data." [Read the paper](https://arxiv.org/abs/2612.15489). Track: Frontier.

A note on this brief: I read the full HTML version of the paper and the abstract and introduction of the companion paper. The analogies and the worked walkthrough are mine; the dog bed story and the numbers are the paper's.

## TL;DR

What an AI remembers about your photos matters as much as how cleverly it searches them, and you can train a "memory writer" agent to connect each photo to the rest of your life before anyone asks a question.

## What it builds on

- **RAG (Day 14)**: the downstream assistant answers questions by searching a library of photo captions, which is retrieval-augmented generation applied to your camera roll.
- **CLIP (Day 15)**: one of the writer's tools finds visually similar photos using CLIP image embeddings.
- **InstructGPT and RLHF (Day 16)**: the writer is trained with reinforcement learning from a judge's scores, a close cousin of learning from human ratings.
- **ReAct (Day 18)**: the writer is an agent that reasons, calls a tool, looks at the result, and decides what to do next.
- Recent frontier days on memory: **Agent memory and dreaming (Day 45)** asked how an AI decides what to remember, and **Leto (Day 62)** argued memory should be judged by whether it helps next time. This paper takes both ideas into photos. **ForgetMeNot (Day 64)** is worth keeping in mind as the privacy flip side.

## The world before this paper

Personal AI assistants are trying to answer questions like "what did I eat on my second trip to Mexico?" or "show me every time that cat showed up at my window." Your photo library holds the answer, but feeding thousands of photos into an AI at once is slow, expensive and unreliable. So the standard trick is to write a text **caption** (a short description) for every photo once, then search those captions. The problem: captions describe each photo in isolation. A caption can say "a gray dog bed on a sidewalk," but it can't say "this is Mochi's old bed, left on the curb the week you moved," because that meaning only exists when you look at other photos. Existing memory tools mostly work on chat history, where people say things out loud in text. Photos don't come with a narrative; the story is scattered across hundreds of pictures taken months apart.

## Core ideas

### 1. Write the memory once, carefully, instead of searching harder every time

The paper splits a personal AI into two separate jobs:

- A **memory writer** (pix2mem-agent) that works ahead of time, photo by photo, rewriting each caption into a **contextualized visual memory**: a caption that still describes what's visible, but also records who, where, which event, and how this photo connects to others.
- A **reader** (a separate, frozen assistant called camroll-agent, from the companion paper) that answers your questions later by searching those memories. "Frozen" means it is never changed during the experiment, so any improvement must come from better memories, not a smarter reader.

The idea is borrowed from text search. In 2024, Anthropic showed that if you add a sentence of context to every chunk of a document before indexing it (so "revenue grew 3%" becomes "From Acme's Q2 2023 report: revenue grew 3%"), search fails far less often. This paper asks: what's the photo version of that, when the context isn't written anywhere and has to be detective-worked out of other images?

Analogy: two ways to handle a shoebox of old family photos. You can dig through the whole box every time someone asks a question. Or a dedicated family historian can go through once, writing on the back of each photo: "Grandma's 70th, the lake house, that's cousin Jo before she moved to Denver." Every future question gets easier and faster. pix2mem-agent is the historian.

### 2. The writer is a detective with six tools and two choices

For each target photo, the writer starts with a plain "cold-start" caption and gets read-only tools to investigate the rest of the camera roll:

1. **SearchCaption**: search other captions by meaning ("birthday dinner" also finds "cake and candles").
2. **GrepCaption**: search captions for exact words, like a name or a place. It uses **BM25**, a classic keyword-matching method.
3. **List**: list photos taken within a date range, to reconstruct a day or a trip.
4. **GetSurrounding**: grab the photos taken just before and after this one.
5. **SearchImage**: find photos that look similar, using CLIP, even if their captions use different words.
6. **ViewImage**: actually look at specific raw photos with a vision model, to check a detail the captions missed. This is the most expensive tool.

After a limited budget of tool calls, the writer must choose one of two endings: **UPDATE** (here is my rewritten caption, max 1,000 characters) or **NO-OP** (the original caption is already good enough, leave it alone). The crucial constraint: the writer never sees the questions it will later be tested on. It has to guess what will be worth remembering.

Analogy: an archivist filing a new document. They pull the folder for the same week, look for other mentions of the same name, compare it to similar-looking items, and then either write a better label or leave the label as is.

### 3. Teaching it what's worth remembering: a two-part grade

How do you train a writer when you don't know the future questions? The authors invent practice questions.

They use **YFCC100M**, a public dataset of about 100 million Flickr photos where many users wrote their own titles and descriptions (something like "Moving day, saying bye to the old place"). Those human notes contain exactly the kind of personal context a caption can't see. For each photo, an AI writes two practice questions:

- A **contextual question** whose answer comes from the user's own note, not from the pixels. Example: "Where was this photo taken?" answered by "Tung Hai University Chapel." The team throws out questions that can be answered from the photo alone, and also throws out questions that an AI agent couldn't answer even after exploring the whole camera roll eight times.
- A **visual question** whose answer is plainly visible in the photo, like "what color is the child's helmet?"

Then each rewritten caption is graded by an **LLM judge** (another AI acting as a grader) that sees only the caption, never the photo, and scores 0 to 10 on how well the caption alone answers each question. The final reward is half "did you capture the personal context" and half "did you keep the visual facts."

Why two parts? With only the context reward, the writer would learn to fill captions with backstory and drop what's actually in the picture. With only the visual reward, it's just a regular captioner. The **dual reward** forces a balance: be a good historian without forgetting to be a good witness.

A smart engineering choice here is that every photo is graded on its own. In real life, you'd only discover that a memory was useful months later, when someone asks a question, which makes training painfully slow and murky (this is called the **credit assignment** problem: which of thousands of memory writes deserves credit for a good answer?). Grading each caption immediately against its own practice questions sidesteps that.

### 4. Training by friendly competition: GRPO

The writer is an open model, Qwen3.8-27B, fine-tuned with a lightweight add-on called **LoRA** (which trains a small set of extra weights instead of the whole model). The training method is **GRPO**, Group Relative Policy Optimization:

1. Give the writer one photo and let it attempt the job 16 separate times. Each attempt explores differently and writes a different caption.
2. The judge scores all 16 captions.
3. Attempts that scored above the group's average are reinforced, so the model becomes more likely to make those choices. Attempts below average are discouraged.
4. Repeat across thousands of photos.

Analogy: a writing teacher who has a student write 16 drafts of the same paragraph, grades them on a curve against each other, and says "do more of what you did in drafts 3 and 11." No separate "coach" model is needed to predict how good a draft should be; the group itself is the baseline.

Training data came from 100 Flickr users with long histories (500 to 5,000 photos spanning over 3 years), yielding about 13,600 practice question pairs. Training took 150 steps on eight nodes of A100 GPUs.

### Worked example: the dog bed

The story is the paper's own opening example. The tool-by-tool steps and the caption wording are my illustration of how the writer would get there:

1. **Target photo**: a gray pet bed sitting by a road. Cold-start caption: "A gray pet bed left beside a roadside curb."
2. **GetSurrounding** shows the photos taken that same week: cardboard boxes, an empty living room.
3. **SearchImage** on the bed finds dozens of earlier photos of the same bed, indoors, with the same dog and cat sleeping in it.
4. **List** for the following weeks shows the same dog and cat in a new bed, in a room the camera roll hasn't shown before.
5. **ViewImage** on a couple of those photos confirms it's the same two pets.
6. **UPDATE**: "The gray pet bed long used by the user's dog and cat, left on the curb during the user's move; later photos show both pets in a new bed at the new home."

A plain caption could never answer "when did I get rid of the old pet bed, and why?" The contextualized one answers it from a single search hit.

## What they showed

**The test.** 20 held-out Flickr users whose photos the writer never trained on, with question sets from the companion benchmark. Two kinds of question: **episodic** (about one specific event, like "what did we eat at the wedding?") and **semantic** (patterns across a long time, like "which cats visit my window?"). The same frozen reader answered every question; only the memories changed. Answers were graded 0 to 10 by an AI judge.

**The headline.** With plain captions, the reader scored 5.875. With pix2mem-agent's memories it scored 6.598, a **12.3% improvement**, beating every alternative they tried, including memories written by the strongest proprietary model they tested (GPT-6-Astra, 6.445).

**Where it helped.** Almost all of the gain came on semantic, pattern-across-time questions: 5.43 jumped to 6.58 (about 21% better). Episodic questions only nudged up, 6.32 to 6.62, and a proprietary writer did slightly better there. That makes sense: a single event is already visible in a cluster of nearby photos, while patterns need connections the writer has to build.

**Three surprises worth knowing:**

- **Training mattered more than model size.** The same open model, untrained but given the same tools and instructions, actually made memories slightly worse (5.818). Reinforcement learning turned it from harmful to the best in the table.
- **Doing more "memory processing" can backfire.** General-purpose coding agents asked to improve the captions through a file system scored worse than doing nothing (about 5.45 to 5.48). Popular memory systems designed for chat (Mem0, HippoRAG, Self-RAG, MemOS) scored far lower, 1.2 to 2.7, though they were run in a simpler setup and weren't built for photos, so that comparison is less apples to apples.
- **Rewriting memory too many times rots it.** One pass took the score from 5.875 to 6.602, and two or three more passes added a little (up to 6.670). But by the fifth pass it fell to 5.736, below the starting point. The authors suspect repeated rewriting either piles up unsupported guesses or trims away useful details, but they can't yet tell which.

**It also made the reader cheaper.** The reader used fewer tokens per answer (about 2,100 down to 1,900 on average). In one real query ("find every cat I saw at the window"), plain captions led the reader to burn about 78,000 tokens and still return a wrong cat; with contextualized memories it found all three correct cats using about 35,000. The cost moves up front: the trained writer spends about 18,000 tokens per photo while writing memory.

**How the writer changed its habits.** Before training, it mostly searched captions over and over, or looked at images over and over (each tool was followed by itself 86 to 88% of the time). After training, it mixed tools like a real investigator: search, then look at the photo, then check what was taken just before and after. Use of the "surrounding photos" tool nearly quadrupled, from 6% of calls to 22%.

**The companion paper** built the benchmark behind all this: 167,286 photos from 213 real people and 17,040 checked question and answer pairs, based on 1,008 needs that real users said they'd want from such an assistant. Its trained reader, camroll-agent, learns when captions are enough and when it must look at the actual pixels, and performs on par with proprietary models including Gemini 3.7 Flash, Claude Opus 5 and GPT 5.6 Sol.

## Limitations

- **AI graders all the way down.** Practice questions were written by an AI, rewards came from an AI judge, and final answers were scored by an AI judge. That's standard now, but it means no human checked most of the "this memory is good" decisions.
- **Flickr is not a camera roll.** These are public photos people chose to post, often with titles. Real phones are full of screenshots, receipts, blurry duplicates and documents, and almost nobody writes captions. The training signal depends on those rare user-written notes.
- **Small test.** 20 evaluation users is a modest sample, and the gains are measured on a 0 to 10 AI-graded scale.
- **Confident fiction risk.** The authors say it directly: the writer can invent unsupported details, and in a permanent memory, a wrong guess ("you moved in October") gets reused forever. The fifth-pass collapse hints at this.
- **Up-front cost.** About 18,000 tokens per photo, times a library of 20,000 photos, is a lot of compute before the first question. The paper doesn't discuss incremental updating when new photos arrive, or how costs scale on a phone.
- **Privacy is not addressed.** The training pipeline uses face recognition against a profile photo to identify recurring people, and the whole point is to infer life events (moving, trips, relationships) the user never stated. Other people in your photos never consented. The paper doesn't discuss consent, deletion, or which inferences a user should be allowed to veto.

## Where this is today

### How it IS used

- **The product category is real and shipping.** Google Photos' **Ask Photos**, powered by Gemini, lets people ask questions like "what did we eat on our trip to Barcelona?" and left early access for more US users in June 2025. Google's **Personal Intelligence** in the Gemini app (expanded to all eligible US users on June 29, 2026) draws on Gmail, Google Photos, YouTube and Search, as an opt-in. These are exactly the "reader" side of this paper. Google hasn't published whether it pre-writes contextual memories the way this paper does, so I can't say how directly the idea is used.
- **Contextual memory for text is mainstream.** Anthropic's 2024 **Contextual Retrieval** technique (prepend 50 to 100 tokens of context to each chunk before indexing) cut retrieval failures by 35% on its own and 67% when combined with keyword search and reranking. It's widely copied in RAG tutorials and tools. This paper explicitly cites it as its inspiration and extends it to photos.
- **"Memory layer" startups.** Companies like **Mem0** (which raised $24 million in October 2025) sell memory as infrastructure for AI apps. Mem0 was one of this paper's baselines, and in this photo setup it scored much lower, which suggests chat-style memory tools don't transfer to visual histories as-is.
- **Open research assets.** The team released a training dataset of Flickr albums on Hugging Face and a long project write-up. I didn't find released model weights or code for pix2mem-agent itself as of today. The paper is two days old.

### How it ISN'T used

- **Caption-each-photo-alone** indexing is what this replaces. It's still the default in most photo search pipelines because it's cheap and simple.
- **"Just throw the whole library at a long-context model"** is the brute-force alternative the companion paper argues against: models miss evidence as context grows, and it's very expensive.
- **Hand-coded memory rules** (store every fact, summarize every week) are what learned memory writing competes with. This paper's evidence, that an untrained writer made memories worse, is a point against relying on prompting alone.

### Lineage

Image captioning (describe one picture) -> RAG over captions (search descriptions instead of pixels) -> contextual retrieval for text (add context before indexing) -> agents that learn how to read personal photo memory (camroll-agent) -> pix2mem-agent: an agent trained to write the memory itself -> what assistants like Ask Photos and Personal Intelligence are racing toward.

## Why it matters for Brendan

**Amelia.** This is the photo version of Amelia's core problem. A raw transcript line ("she said Thursday works") is like a plain caption: accurate but context-free. The paper's recipe maps directly: after each conversation, a writer agent looks at that person's earlier conversations and rewrites the memory as "Priya confirmed Thursday for the pitch rehearsal she first proposed last week." Two lessons transfer well. First, the dual reward: score memories both on context and on fidelity to what was literally said, or the writer will drift into storytelling. Second, the fifth-pass collapse: don't let a background job keep rewriting the same memory forever; write once, refine sparingly, and keep the original record underneath.

**Your relationship continuity and memory startups.** The paper treats memory quality as its own product axis, separate from how smart the assistant is, which is a useful framing for a startup pitch: you can win on memory without building the best model. But it also shows the permission problem your "permissioned" angle is built for. The writer infers things nobody said ("the user is moving") and links faces across years. A permissioned memory product needs a clear line between what the user stated, what the AI inferred, and who else appears in the memory, with the ability to see and veto inferences. This paper doesn't draw that line; your product could.

**Unstall, briefly.** A real estate agent's camera roll is hundreds of near-identical kitchens. A writer agent that labels each photo with the listing, showing date and client ("412 Elm, second showing with the Parks, the cracked tile they flagged") would make questions like "send the Parks the photos of the tile issue" answerable by voice.

## Key terms

- **Contextualized visual memory**: a photo caption that records not just what's visible but who, where, which event, and how it connects to other photos.
- **Memory writer vs. reader**: the writer prepares memories ahead of time; the reader searches them to answer questions later. This paper trains only the writer.
- **Cold-start caption**: the plain, one-photo-at-a-time description the writer starts from.
- **Dual reward**: a training score that's half "captured the personal context" and half "kept the visual facts," so neither crowds out the other.
- **GRPO**: a reinforcement learning method that has the model try the same task many times and rewards the attempts that beat the group's average.
- **Episodic vs. semantic questions**: about one specific event, versus about patterns across a long stretch of time.

## If you only have 10 more minutes

Read the introduction (the dog bed story makes the whole idea click) and then Section 5, Results, with Table 1: it's short and shows the most surprising findings, that an untrained writer makes things worse and that general agents fall below doing nothing. Then glance at Figure 4 and Section 6 on how tool habits changed and why rewriting five times backfires. Skip the GRPO equations in Section 3.2 and the appendix tool schemas unless you plan to build this.

## One question to think about

The writer decided, on its own, that a photo meant "the user is moving." For a memory product people trust with their lives, which inferences should an AI be allowed to write down silently, which should it ask about first ("looks like you moved in October, should I remember that?"), and which should it never write at all, especially about the other people in the photos?

## Sources

- [pix2mem-agent: Learning to Write Contextualized Visual Memories for Personal AI Agents (arXiv 2612.15489)](https://arxiv.org/abs/2612.15489)
- [Full paper, HTML version](https://arxiv.org/html/2612.15489)
- [Companion paper: Learning to Reason over Long-Horizon Personal Visual Data (arXiv 2612.15482)](https://arxiv.org/abs/2612.15482)
- [Project page: Multimodal Personal AI Agents](https://thaoshibe.github.io/multimodal-personal-agent/)
- [Hugging Face Daily Papers API listing, December 9, 2026](https://huggingface.co/api/papers)
- [Google: Updates to Ask Photos and search in Google Photos](https://blog.google/products-and-platforms/products/photos/updates-ask-photos-search/)
- [Google: Personal Intelligence expands to all eligible US users](https://blog.google/innovation-and-ai/products/gemini-app/personal-intelligence-nano-banana-us-expansion/)
- [Anthropic: Introducing Contextual Retrieval](https://anthropic.com/research/contextual-retrieval)
- [TechCrunch: Mem0 raises $24M to build the memory layer for AI apps](https://techcrunch.com/2025/10/28/mem0-raises-24m-from-yc-peak-xv-and-basis-set-to-build-the-memory-layer-for-ai-apps)
