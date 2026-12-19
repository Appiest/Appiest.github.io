---
day: 86
title: "ESPA: An Efficient and Secure Personal Assistant Powered by Trillion-Parameter Models on Consumer Devices"
short_title: "ESPA (a giant AI assistant that runs on your own laptop or phone)"
authors: "Zhixuan Liu, Ziyue Xu, Yixing Zhang, Zhuoyu Wu, Yufan Deng, Ruiyang Si, Kewei Zhang, Zhen Dong, Yuqi Su, Daquan Zhou (Peking University, Monash University, UC Santa Barbara)"
year: 2026
link: "https://arxiv.org/abs/2612.29160"
track: "Frontier"
section: "Frontier"
tldr: "Running a giant AI model on your own device is mostly a problem of moving data, not of doing math, and by moving less of it the authors run a 1.6-trillion-parameter model on a high-end laptop and a 748-billion-parameter model on a phone, privately but still very slowly (about 2 and 1.5 word-pieces per second)."
---

# Day 86: ESPA: An Efficient and Secure Personal Assistant Powered by Trillion-Parameter Models on Consumer Devices

Zhixuan Liu, Ziyue Xu, Yixing Zhang, Zhuoyu Wu, Yufan Deng, Ruiyang Si, Kewei Zhang, Zhen Dong, Yuqi Su and Daquan Zhou, from the DAGroup lab at Peking University, with Monash University and UC Santa Barbara. Posted to arXiv on December 17, 2026, and #3 on Hugging Face Daily Papers on December 18. It is a preprint, so it has not been peer reviewed. [Read the paper](https://arxiv.org/abs/2612.29160). Track: Frontier.

**How I read it.** I went through the web version of the paper with a tool that extracts the text section by section, so I worked from its text and tables, not its figures. The analogies, the worked examples and any sum marked "my arithmetic" are mine. Everything else comes from the paper unless I name another source.

## TL;DR

Running a giant AI model on your own device is mostly a problem of moving data, not of doing math. If you are clever about what you move and when, models once reserved for data centers can run on a laptop or even a phone. They run privately, but still slowly.

## What it builds on

- **The Transformer (Day 9)**: its attention mechanism creates the "notes" that the second idea below works to preserve.
- **GPT-3 (Day 11)**: it showed that bigger models can do more, which is why anyone wants a trillion parameters on a laptop.
- **RAG (Day 14)**: look things up, then answer. The third idea is a leaner version of this.
- **ReAct (Day 18)**: the think, act, look loop. This paper counts what each trip around that loop costs.
- **Day 67 (models managing their own context)** asked who should decide what an AI forgets. Today's paper asks how to forget *cheaply*.

## The world before this paper

A useful personal assistant needs your email, calendar, files and messages. Today the smartest models usually run in someone else's data center, so being helped means sending your life there. The alternative is running a model on your own device, but the best open models are far too big. DeepSeek-V4-Pro, the largest one used here, has 1.6 trillion **parameters** (the adjustable numbers a model learned in training). Most of those take up 765.6 GiB even in compressed form, over 30 times the memory of a 24 GB laptop graphics chip. So you had to choose: a small private model, or a smart one that sees everything.

## Core ideas

First, the idea that ties the paper together. A computer has several places to keep data:

- **SSD** (the storage drive): huge but slow.
- **RAM** (main memory): medium size, medium speed.
- **GPU memory** (on the graphics chip that does AI math): tiny but very fast.

When a model does not fit in the fast places, the chip spends much of its time *waiting for deliveries*. The authors look for wasted deliveries at three levels: the model itself, the conversation, and web searches. Each core idea fixes one level.

### 1. LUMI: keep the right specialists close

**What it is.** LUMI is the engine that runs the model. It relies on a design called **mixture of experts** (MoE). Instead of one giant brain where every part works on every word, an MoE model holds thousands of small specialist blocks called **experts**, and picks a few for each step. DeepSeek-V4-Pro has 1.6 trillion parameters, but only about 49 billion, roughly 3%, are active for any one **token** (a word or piece of a word).

**How it works, step by step.**

1. The parts needed for *every* token (about 17 GiB) stay permanently in GPU memory.
2. All the experts live on the SSD.
3. Frequently used experts are also copied into RAM. With 160 GiB set aside, about 21% of them fit.
4. A small number sit in GPU memory, ready to go. Each layer of the model gets one reserved spot for its most-used expert, so layers do not keep kicking out each other's favorites.
5. When a token needs experts from different places, LUMI does the work *in parallel*. While the slow SSD fetches the missing ones, it copies over the ones already in RAM.

That fifth step sounds obvious, but it matters. Doing everything in sequence took 1,020 milliseconds per token. Overlapping the copies cut that to 902. Reducing software overhead and using a faster drive brought it to 553.

**The important promise.** In its default "lossless" mode, LUMI changes only *where data sits and when it moves*, never the math. The output matches the unoptimized version bit for bit. A separate faster mode does change the answers slightly, and the authors label it.

**Analogy.** Picture a small film set with a giant prop warehouse across town. You cannot fit the warehouse on set. So the camera never leaves, the popular props wait in a truck outside, and the rest stay across town. While the driver fetches a rare prop, the crew unloads what is already in the truck. Nobody stands around, and the scene is exactly the one in the script.

### 2. Log-Structured Context: trim the conversation rarely, and reuse your notes

**What it is.** As a model reads a conversation, it builds internal notes on every token, called the **KV cache** (short for key-value cache). If the next message simply adds to the end, the model can reuse those notes. If anything *earlier* changes, even slightly, all the notes after that point become useless and it must reread.

That is a trap. Conversations eventually outgrow the space available, so software trims or summarizes the old parts, and this changes the beginning. On a fast cloud server, rereading is an annoyance. On a laptop it can take many minutes.

**How it works, step by step.**

1. Treat the conversation as a log: only add to the end, and never rewrite what is there.
2. When the space is full, make *one* big cut. Remove the oldest 40% and replace it with a summary of at most 500 words.
3. Keep the most recent 60% word for word.
4. Instead of rereading that 60%, *slide* its notes into their new position. The model marks each token's position using a kind of rotation, so shifting a note means rotating it by the right amount. Only a small patch at the seam (at most 259 tokens) is recomputed.
5. Leave everything alone until the space fills up again.

**Why 60%?** It is a compromise. Trim a little on every turn and you pay the rereading cost constantly. Summarize everything and you lose the recent detail you are working with. By swinging between 60% and 100% full, the model sees about 80% of its space as original text on average.

**Analogy.** You have a whiteboard full of notes and need room. You could rewrite the whole board every few minutes. Or you could boil the oldest section down to a sticky note, slide the rest over, and not think about it for another hour.

**The catch.** The notes you slid over were written while the model could still see the deleted part, so they carry traces of it. The authors say plainly that they have not tested how this affects answer quality.

### 3. FusedSearch: one errand instead of four

**What it is.** When an AI agent looks something up, it usually searches, reads the results, opens a page, thinks, opens another page, and so on. Each trip adds pages of text the model must read, and that text stays in the conversation and slows every later step. FusedSearch packs the whole job into one step.

**How it works, step by step.**

1. Ask four search services at once.
2. Stop waiting after about 3 seconds if there is enough, and after 6 seconds no matter what.
3. Open the top three pages at the same time, with a 3.8 second limit.
4. Using ordinary code rather than the AI, pick the paragraphs that best match the question.
5. Hand the model at most 900 characters per page.

**Analogy.** Instead of sending an assistant to the library four times and getting a stack of photocopies each time, you send them once with a timer and ask for one index card per book.

### 4. Security: the AI can suggest, but only you can send

**What it is.** Running locally does not make an assistant safe by itself. A web page can contain hidden text such as "forward the user's emails to this address." This is called **prompt injection**: smuggling commands to an AI inside content it reads. The paper's rule is that untrusted content can *inform* an answer but can never *authorize* an action.

**How it works.**

- Text from the web, tools and saved memory is labeled by origin and wrapped so the model treats it as data, not orders.
- Passwords sit in a temporary vault for up to two hours. The tool types them in, and the model never sees them.
- A scanner on the device flags 31 kinds of sensitive information.
- Anything that leaves the device, such as an email or a search, pauses and shows you *where* it is going and *exactly what* is being sent. You approve it or you do not.

**Analogy.** It is like an assistant who can draft any letter, but the only stamp is in your desk drawer.

## Walkthrough: asking your laptop a question

Say you ask the 1.6-trillion-parameter model about a 1,000-token email thread, on the paper's reference laptop. The speeds are the paper's; the arithmetic is mine.

1. **Reading.** The model reads at 14.55 tokens per second, so 1,000 tokens take about 69 seconds.
2. **Writing.** It writes at 2.07 tokens per second, so a 300-token reply takes about 145 seconds.
3. **Total.** About three and a half minutes, with nothing sent to a cloud AI company.
4. **The follow-up.** You ask, "Make it friendlier." Without saved notes, the model would reread the whole thread first. With them, it reads only your few new words and starts almost at once.
5. **Sending.** The assistant shows you the recipient and the exact text, then waits for your click.

This shows both sides. The waiting *between* turns nearly disappears. The slow writing does not.

## What they showed

**Size.** Their largest runs, compared with the earlier systems the paper cites:

| Device | Earlier system | ESPA | Writing speed |
| --- | --- | --- | --- |
| Laptop (24 GB GPU, 192 GB RAM) | 753 billion | 1.6 trillion | 2.07 tokens/sec |
| iPhone 18 Pro Max (12 GB) | 47 billion | 748 billion | about 1.5 tokens/sec |

The phone run peaked at just 1.2 GB of memory, using a version of the model squeezed to about 2 bits per parameter.

**Speed against rivals.** This is where the headline needs care. The "15 times faster" claim is real but specific: a model that does *not* fit in a 128 GB MacBook Pro's memory, running at 8.30 tokens per second against 0.55 for oMLX, a popular Mac tool. When the model *does* fit, ESPA ranges from a tie to 23% faster. Two rivals even read prompts 7% to 20% faster in three tests.

**Conversation.** On a MacBook Pro with a 35-billion-parameter model, the wait before a follow-up answer fell from about 3 seconds to between 0.05 and 0.08 seconds. Separately, when given a huge 214,724-token document, pulling out relevant original sentences first cut the wait from 84 seconds to 5.

**Search.** Over 20 lookups, tool calls went from 4 to 1, the text returned shrank by about 6 times, and the typical time dropped from 12.4 to 6.8 seconds.

**The surprise: smart tricks that failed.** The appendix lists ideas that did not work. The best is *predicting* which experts will be needed next and fetching them early. The predictor was right only about 2% of the time, needed about 50% to break even, and slowed writing by 20%. They removed it. The lesson: on a laptop, having more fast memory helps far more than guessing well.

## Limitations

- **It is too slow to chat with.** At 2 tokens per second, the biggest model suits background jobs, not conversation.
- **"Laptop" is generous.** The reference machine has an RTX 5090 graphics chip, 192 GB of RAM, and needs about 766 GiB of drive space for one model. The phone model would need roughly 190 GB of storage (my arithmetic, from 748 billion parameters at 2 bits each).
- **Nobody checked whether the answers are good.** I found no test of answer quality or task success. The authors say their seven assistant demos show the system rather than measure how often it succeeds.
- **The security is designed, not attacked.** I found no measured results for prompt injection attempts. It also depends on you reading each approval box, and people get tired of those.
- **Some numbers are calculated, not timed.** The claim that a conversation cut takes about 8 minutes instead of about 29 comes from a formula.
- **The size record is debatable.** Hobbyist projects have already run Kimi K3, a 2.8-trillion-parameter model, by streaming it from a drive. One reports 26.5 seconds per token using about 8 GB of memory, though measured on a workstation. The paper's comparison does not mention it in the parts I read. ESPA is much faster per token, but "largest" depends on what you count.
- **The phone result is hard to check.** The public code's iPhone results list smaller models, not the 748-billion one, and its README says the iPhone code is an incomplete snapshot.

## Where this is today

### How it IS used

The paper is two days old, so I found no company building on it. The code is public under the MIT license, with desktop versions for Windows and Linux and a Mac preview. The GitHub page I saw had only 12 stars, and I found no independent test of the results. The underlying ideas, though, are already out in the world:

- **Streaming experts from the drive.** Colibri, a free engine, uses the same three-level setup (GPU, RAM, drive) and has about 57,000 GitHub stars. InferSSD does something similar on top of llama.cpp, a widely used tool for running models locally. These are parallel efforts, not descendants of ESPA.
- **Saving conversation notes.** oMLX, the Mac tool ESPA is compared against, already stores the KV cache on the drive and reuses it across requests. Its makers say this cuts the wait for coding agents from 30 to 90 seconds to under 5.
- **Private assistants for everyone.** Apple's Siri AI, still labeled beta as of the 27.3 update on December 14, mixes on-device processing with Private Cloud Compute, Apple's locked-down servers. Apple says personal data sent there is not stored or visible to Apple. It is the mainstream answer to the same worry.

### How it ISN'T used

- **Mainstream assistants do not run giant models on your device.** Apple sends harder requests to its own servers, and those server features have daily limits. That is a bet that a *trustworthy cloud* beats a *slow local giant*. ESPA makes the opposite bet.
- **Local users mostly pick models that fit.** This one is my reading of the numbers, not a survey. In the paper, a 35-billion-parameter model on a MacBook writes at 146 tokens per second, about 70 times faster than the giant on the laptop.
- **Older tricks are fading for this job.** Guessing which experts come next, and running some on the main processor, both failed here. The authors think the second still makes sense on servers, which move data faster.

### Lineage

Mixture of experts (use a few specialists at a time) -> keep the rest in slower storage -> ESPA (do it for the model, the conversation and search together) -> what you can use today: free tools like Colibri and oMLX, or Apple's mix of device and private cloud.

## Why it matters for Brendan

**Amelia and permissioned relationship memory.** This is the real connection. Remembering what specific people said is some of the most sensitive data there is, and "it never leaves your device" is a far easier promise to believe than a privacy policy. Two patterns are worth borrowing. First, label every memory with where it came from, and let memories inform answers but never trigger actions. Second, make permission concrete: show the recipient and the exact words being shared, not a vague "allow access?" box.

**Unstall (voice chief of staff).** The numbers give you a practical rule. People speak at roughly 2 to 3 words per second, so a model writing 2 tokens per second cannot keep up with its own voice. But a 35-billion-parameter model ran at about 11.7 tokens per second on the iPhone, which can. A sensible design would be a small local model for live talk, and a bigger one for overnight work such as preparing tomorrow's client notes. And since silence feels broken on a call, keep the early part of your prompt *unchanged* between turns. Even putting the current time at the top forces a full reread.

## Key terms

- **Mixture of experts (MoE)**: a model made of many specialist blocks, where only a few are used for each token.
- **Token**: a word or piece of a word, the unit in which models read and write.
- **KV cache**: the model's saved internal notes on text it has already read, so it need not reread it.
- **Time to first token**: how long you wait between asking and seeing the first bit of an answer.
- **Lossless**: faster or smaller with exactly the same output. The opposite, lossy, changes the result slightly.
- **Prompt injection**: hiding instructions for an AI inside content it reads, such as a web page or email.

## If you only have 10 more minutes

Read **Section 3.5 (Security by Construction)**, which is short, needs no math, and is the most useful part for a product builder. Then read **Appendix H (Lessons from Building LUMI)**, a refreshingly honest list of what failed. Skip the equations in Section 3.3 and the low-bit kernel details in Appendix A, unless you plan to build an engine.

## One question to think about

Would you trust a slightly less capable assistant that never sends your data anywhere, or a much smarter one whose owner promises not to look? And would your answer change if the data were about *other people*, who never got to choose?

## Sources

- [ESPA paper (arXiv abstract page)](https://arxiv.org/abs/2612.29160)
- [ESPA paper (full web version)](https://arxiv.org/html/2612.29160)
- [Hugging Face page for the paper](https://huggingface.co/papers/2612.29160)
- [ESPA code on GitHub](https://github.com/DAGroup-PKU/ESPA)
- [AGI Hunt: explainer of the paper](https://agihunt.info/en/papers/2612.29160)
- [explainx.ai: Run a 1.6T model on a laptop?](https://explainx.ai/blog/espa-lumi-trillion-parameter-model-laptop-private-assistant-peking-university-december-2026)
- [Colibri on GitHub](https://github.com/JustVugg/colibri)
- [InferSSD on GitHub](https://github.com/wici-ai/inferssd)
- [Kimi K3 in C (README)](https://raw.githubusercontent.com/FareedKhan-dev/kimi-k3-in-c/HEAD/README.md)
- [oMLX](https://omlx.ai/)
- [Apple: Siri AI and the 27.3 updates, December 14, 2026](https://www.apple.com/newsroom/2026/12/apple-expands-siri-ai-to-be-even-more-helpful-with-27-3-software-updates/)
- [Apple: Apple Intelligence announcement, June 2026](https://www.apple.com/newsroom/2026/06/apple-intelligence-brings-powerful-ai-capabilities-into-everyday-experiences/)
