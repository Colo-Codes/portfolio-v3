---
title: 'Build Your Own Agent: Creating a Custom LLM Harness from Scratch'
description: 'A practical walkthrough of building a Claude Code style LLM harness from scratch with TypeScript, tools, and a simple agent loop.'
longDescription: "I built a small Claude Code inspired agent harness to understand how LLMs use tools to read files, run shell commands, write output, and keep working across multiple turns. I'll walk you through the core concepts behind the project, from system prompts and tool definitions to the agent loop, parallel tool execution, safety guardrails, and real examples from the terminal."
coverImage: 'cover.png'
year: '2026'
categories: ['AI', 'Agents', 'Harness', 'Claude Code']
techStack: ['TypeScript', 'Node.js', 'Bash']
repoUrl: 'https://github.com/Colo-Codes/project-custom-llm-harness'
featured: true
order: 1
keyTakeaways:
  - '**AI agents are less mysterious once you build one yourself.** At the core, they are a loop between the model, your program, and the tools your program exposes.'
  - '**LLMs do not actually run code or access files by themselves.** They emit structured tool requests, and your harness decides how to execute them.'
  - '**The agent loop is the heart of the whole system.** The model asks for a tool, the program runs it, the result goes back to the model, and the process repeats until the task is done.'
  - '**A useful LLM harness does not require a huge amount of code.** With a small REPL, a few tools, and the Anthropic SDK, you can build a working mini Claude Code style agent.'
  - '**Tool design matters a lot.** Clear names, good descriptions, useful schemas, structured outputs, and graceful errors make the model much more effective.'
  - '**Safety guardrails are essential when tools touch the filesystem or shell.** Path sandboxing, file size limits, command timeouts, and output caps help reduce the blast radius when the model does something unexpected.'
  - '**Parallel tool execution can make agents much more efficient.** When the model requests multiple independent tool calls, running them concurrently can reduce latency without complicating the user experience.'
  - '**Building your own harness opens the door to custom agents.** Once you understand the pattern, you can create agents for internal APIs, niche workflows, proprietary data, project automation, or anything a general tool would never support.'
---

I've been using Claude Code for a while now, and like any developer who relies on a tool daily, I eventually got curious about what's happening behind the scenes. How does an LLM that can only produce text somehow end up reading my files, running `curl` commands, and writing new files to disk? The "AI agent" buzzword gets thrown around so much that it started feeling like magic. And magic usually means I don't understand them yet.

So, using Mihail Eric’s “[**The Emperor Has No Clothes: How to Code Claude Code in 200 Lines of Code**](https://www.mihaileric.com/The-Emperor-Has-No-Clothes/)” great article as inspiration, I decided to build my own mini version of Claude Code from scratch. A small [REPL](https://en.wikipedia.org/wiki/Read%E2%80%93eval%E2%80%93print_loop), a handful of tools (read files, write files, list directories, run bash), and an agent loop glueing everything together. No fancy frameworks, just the Anthropic SDK and some TypeScript.

The result is a project I've pushed to [GitHub](https://github.com/Colo-Codes/project-custom-llm-harness), and in this article, I'll walk you through what I built, the concepts I had to wrap my head around, and some real runs showing the agent in action. If you've ever wondered how Claude Code actually works, or you want to build something similar for your own use case, this is for you.

Here’s a quick demo showing the custom harness at work:

![Prompt demo](./prompt-3-video.mp4)

Let's dig in.

## Why Bother Building One?

Before we get into the code, it's worth asking: why build this at all when Claude Code already exists and works beautifully?

A few reasons I kept coming back to:

1. **Understanding through building.** Using a tool is one thing; knowing what makes it tick is another. Once I built my own harness, the behaviour of Claude Code (and any other agent) stopped feeling mysterious.
2. **It's a genuinely small amount of code.** The core agent loop fits on a single screen. I expected way more machinery.
3. **Custom tools are where the real power is.** Once you understand the pattern, you can build agents that do things no general-purpose tool would do: hitting your company's internal APIs, manipulating proprietary data formats, automating niche workflows.

By the end of the project, I had a working REPL that could do things like _"summarise all the `npm` packages in this project with their current download stats and save it to a file"_, and watch the model orchestrate eight parallel shell calls to do it. Not bad at all.

![Not bad at all](./not-bad.gif)

## What is an LLM, Really?

Let's start from the beginning. A **Large Language Model** is a neural network trained to predict the next chunk of text (a "token") given the text that came before. That's it. When you chat with Claude, ChatGPT, or Gemini, you're sending a sequence of messages to such a model and getting back a continuation.

![Tokenizer](./tokenizer.png)

_Source: https://platform.openai.com/tokenizer_

Three facts became absolutely critical for this project:

- **The model is stateless.** Every API call is independent. If you want it to remember the previous turn, _you_ must send the previous turn back in the next request. That's what the "history" in this project is: a plain array of messages we prepend to every call. Anthopic provides [improvements](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) to this approach, but I wanted to keep it simple.
- **The model can only produce text.** It cannot, by itself, read a file on your computer or run `git status`. It only emits tokens.
- **Tool use is a structured way for the model to say: "I would like to run `read_file` with `path='src/index.ts'`".** Your code then actually runs the tool and sends the result back. This is the entire trick behind "AI agents". Here’s we the “magic” happens.

That last one was the "aha!" moment for me. The model isn't running code. It's emitting a structured request, _you_ run the code, and then you tell the model what happened. The **agent loop** is just the scaffolding around that dance.

An Anthropic API request is basically this:

```json
{
  "model": "claude-sonnet-4-6",
  "max_tokens": 4096,
  "system": "You are a coding assistant...",   // system prompt
  "tools":   [ /* tool definitions */ ],
  "messages": [
    { "role": "user",      "content": "list the files in src" },
    { "role": "assistant", "content": [ /* text + tool_use blocks */ ] },
    { "role": "user",      "content": [ /* tool_result blocks */ ] },
    ...
  ]
}
```

The model responds with a list of _content blocks_ (text blocks, tool_use blocks) plus a `stop_reason`. That's what we'll be looping around.

This is a good moment to give you a quick reminder that you can find the code for this project on my [GitHub](https://github.com/Colo-Codes/project-custom-llm-harness).

## What is a "Harness"?

A **harness** is the code around the model that makes it useful for a given task. At minimum it does five things:

1. Sends requests to the model's API.
2. Parses the response.
3. If the model asked to use a tool, actually runs the tool.
4. Sends the tool's output back to the model.
5. Repeats until the model says it's done.

That's all this project is. Everything else (spinner, markdown rendering, input box) is polish.

![The Agent Harness](./the-agent-harness.png)

The diagram above shows the high-level choreography. The **Harness** is the yellow box, which is the structure around a program (blue lifeline) plus an LLM (green lifeline). Nothing about this box is Anthropic-specific. Claude Code, our little REPL, and any other "AI agent" you've heard of most likely fit this overall shape (although I recently noticed that Claude Code has [some optimisations around programmatic tool calling](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling)).

Read it top to bottom:

1. The **user** sends a message.
2. The **program** (harness code) forwards it to the **LLM**.
3. The LLM decides it needs a tool, and returns a "please call this tool" message back to the program.
4. The program _actually runs_ the tool on the machine (the model can't, it only emits text).
5. The program forwards the tool's output back to the LLM.
6. The LLM turns that result into a final answer.
7. The program relays that answer to the user.

The loop-back arrow between program and LLM (steps 3 to 5) can repeat many times in one turn. That loop is the heart of the project, and we'll unpack it shortly.

## Project Setup

A quick tour of the [scaffolding](https://github.com/Colo-Codes/project-custom-llm-harness) before we get to the interesting parts.

- **`package.json`:** nothing exotic. I'm using `"type": "module"` for native ES modules, `tsx` to run TypeScript directly (no compile step), and a handful of dependencies: `@anthropic-ai/sdk` (the official Anthropic client), `dotenv` (loads `.env.local`), `ora` (spinner), `cli-markdown` (renders markdown in the terminal), and `string-width` (measures display width of unicode for the input box in the terminal).
- **`.env.local`:** this file holds secrets. Git must never see it:

```
ANTHROPIC_API_KEY=sk-ant-...
```

The `.gitignore` has `.env*.local` so it won't be committed. Losing an API key to a public repo is a classic mistake, and I wanted to defend against it by default.

- **`src/config.ts`** holds the knobs:

```tsx
dotenv.config({ path: '.env.local' })

export const MODEL = 'claude-sonnet-4-6'
export const MAX_TOKENS = 4096
export const MAX_WRITE_BYTES = 1_000_000
export const MAX_HISTORY_TURNS = 40
export const BASH_TIMEOUT_MS = 30_000
export const BASH_MAX_BUFFER = 1_000_000
```

A couple of these deserve a note. `MAX_TOKENS` is the model's hard upper bound on how long a single response can be. I set 4096 tokens (around 3000 words). If it hits this cap mid-answer, the API tells us (`stop_reason === 'max_tokens'`) and we surface that back to the user instead of silently truncating. The other caps exist to bound blast radius if the model misbehaves, and we'll see each of them in action later.

## The System Prompt

![The system prompt](./system-prompt.png)

The system prompt is where you set the persona, the house rules, and the output format. Mine is short and deliberate:

```tsx
export const systemPrompt = `You are a coding assistant whose goal is to help users solve coding tasks.
When the user asks about a file's contents respond with a short preview (at most the first 10 lines) inside a fenced Markdown code block and summarise the rest in plain language rather than quoting it in full.
Always prefer tool use over guessing. After a tool call, incorporate the result and continue until the task is complete.`
```

Two things in there are doing real work:

- **"prefer tool use over guessing"**: without this, the model might end up making up the contents of files instead of reading them. Saying so explicitly nudges the behaviour.
- **"after a tool call, incorporate the result and continue"**: reminds the model that the agent loop _will_ give it another turn, so it doesn't need to answer prematurely.

I deliberately did **not** list each tool in the system prompt. The `tools` field in the API request already documents them (name, description, and JSON schema for inputs). Repeating that in the system prompt just wastes tokens and risks drift.

## Tools: How the Model Reaches Out to the Machine

![read_file tool](./read-file.png)

This is where things get interesting. A tool has three parts:

1. **Definition** (as [required by Anthropic’s API](https://www.anthropic.com/engineering/advanced-tool-use))**:** metadata the API sends to the model: `name`, `description`, and a JSON Schema for its input.
2. **Handler:** a function _in your code_ that actually does the work when the model invokes the tool.
3. **Result:** a string the model will see on the next turn.

Every tool in this project implements the `Tool` interface from `src/types.ts`:

```tsx
export interface ToolResult {
  content: string // sent back to the model
  display: string // one-line human summary printed to the terminal
}

export interface Tool {
  definition: ToolDefinition
  handler: (input: Record<string, unknown>) => Promise<ToolResult> | ToolResult
}
```

Splitting `content` and `display` is a small detail I'm pretty happy with. `content` is what the _model_ sees, often a JSON blob so it can parse it easily. `display` is what the _human_ sees, a practical one-liner so you're not staring at walls of JSON while the agent works (trust me, it’s not fun 😅).

### Sandboxing: The Most Important 10 Lines in the Project, from a Security Perspective

Before writing any tool that touches the filesystem, it's worth thinking about what happens if the model writes `path = "../../../etc/passwd"`. That path resolves outside your project. `safeResolve` prevents this:

```tsx
export function safeResolve(rel: string, root = process.cwd()): string {
  if (path.isAbsolute(rel)) throw new Error(...);
  const full = path.resolve(root, rel);
  const rootWithSep = root.endsWith(path.sep) ? root : root + path.sep;
  if (full !== root && !full.startsWith(rootWithSep)) throw new Error(...);
  return full;
}
```

We treat `process.cwd()` (the directory you were in when you ran `npm start`) as the sandbox root. `path.resolve` normalises `../` segments, and then we check the result still lives inside the root. If it doesn't, we refuse.

Every filesystem tool runs its input through `safeResolve` first. Even if the model is jailbroken or ignores the system prompt, it can't touch files outside the project.

### The Four Tools

I kept the toolkit small:

- [**`read_file`**](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/tools/read-file.ts) runs `safeResolve`, then `fs.readFile`, and returns the raw UTF-8 contents to the model plus a short display line (file path, bytes, lines) to the terminal.
- [**`write_file`**](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/tools/write-file.ts) adds two guardrails on top of `safeResolve`: a size cap (`MAX_WRITE_BYTES`, 1 MB) to stop a runaway model filling your disk, and auto-creation of parent directories so the model can write to paths whose folders don't exist yet.
- [**`list_dir`**](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/tools/list-dir.ts) returns a JSON array of `{ name, type }` entries for each item in the directory. JSON makes the result easy for the model to parse.
- [**`bash`**](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/tools/bash.ts) is the most powerful and most dangerous one:

```tsx
const { stdout, stderr } = await execAsync(cmd, {
  cwd: process.cwd(),
  timeout: BASH_TIMEOUT_MS, // 30 s
  maxBuffer: BASH_MAX_BUFFER, // 1 MB combined
  shell: '/bin/sh'
})
```

I wrapped Node's `child_process.exec` with `promisify` so we can `await` it. The timeout kills hanging processes, and `maxBuffer` caps runaway output. The tool returns a JSON blob either way:

```json
{
  "ok": true,
  "exitCode": 0,
  "stdout": "...",
  "stderr": "...",
  "timedOut": false
}
```

One decision worth calling out: non-zero exits become `ok: false` but we do **not** throw. Why? Because an exit code of 1 from `grep` (no match) is a valid, useful signal for the model. If we threw, the model would only see an exception and couldn't use that signal.

Finally, the tool registry in [`src/tools/index.ts`](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/tools/index.ts) wires everything up:

```tsx
export const tools: Tool[] = [readFile, writeFile, listDir, bash]
export const toolMap = new Map(tools.map(t => [t.definition.name, t]))
export const toolDefinitions = tools.map(t => t.definition)
```

`toolDefinitions` is what we send to the API (the model never sees the handler, only the metadata). `toolMap` is what the loop uses to find the right handler given a `tool_use` name.

## The Agent Loop: The Heart of the Project

This is the bit I wanted to understand most before I started. How do you turn "the model emitted a tool_use block" into "the tool actually ran and the model got the result"? Let's look at the diagram first, then the code.

![The Agent Loop](./the-agent-loop.png)

The diagram splits into two nested loops:

- **Internal loop** (the light-grey box): handles one user prompt. While the LLM keeps asking for tools, the program keeps extracting `tool_use` blocks into a `toolUses` array, invoking each `tool.handler()`, and feeding the combined `tool_result` back in as a user-role message. The loop exits the moment a response comes back with `stop_reason: end_turn` instead of `tool_use`.
- **External loop** (the outer light-yellow dashed box): one iteration per REPL turn. Before the final reply goes back to the user, the program trims the `history` array so the next turn doesn't carry unbounded context.

Here's pseudocode first, because [the real code](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/agent/loop.ts) has a bit of ceremony that can obscure the idea:

```
append user message to history
loop:
    response = model.create(history, tools)
    append response to history
    if response says "done":
        return text
    if response says "call tool X with args A":
        result = handlers[X](A)
        append result to history
        continue
```

Now the actual thing (simplified):

```tsx
export async function runAgent(userMessage, history = []) {
  const messages = [...history, { role: 'user', content: userMessage }];

  while (true) {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: systemPrompt,
      tools: toolDefinitions,
      messages,
    });

    messages.push({ role: 'assistant', content: response.content });

    if (response.stop_reason === 'end_turn' || response.stop_reason === 'max_tokens') {
      // extract text blocks and return
      return { reply, history: trimHistory(messages, MAX_HISTORY_TURNS) };
    }

    if (response.stop_reason !== 'tool_use') throw ...;

    // one or more tool calls → run them in parallel
    const toolUses = response.content.filter(b => b.type === 'tool_use');
    const toolResults = await Promise.all(toolUses.map(async (block) => {
      const tool = toolMap.get(block.name);
      const result = await tool.handler(block.input);
      return { type: 'tool_result', tool_use_id: block.id, content: result.content };
    }));

    messages.push({ role: 'user', content: toolResults });
  }
}
```

A few concepts buried in there are worth unpacking.

### `stop_reason`

Every response tells us _why_ it stopped generating:

- `end_turn`: the model thinks it's done. Return the text.
- `tool_use`: the model emitted one or more `tool_use` blocks; we have to run them and send the results back.
- `max_tokens`: the model ran out of room. We surface this to the user.

### Tool Results Are a User-Role Message

This one confused me at first. The Anthropic API models the conversation as alternating user/assistant turns. Tool results are considered "user-side" input. The program, acting on behalf of the user, is replying to the model with what the tool did. Each `tool_result` block carries a `tool_use_id` that ties it back to the corresponding `tool_use` from the previous assistant turn.

```json
{
  "role": "user",
  "content": [
    {
      "type": "tool_result",
      "tool_use_id": "toolu_01...",
      "content": "[{name:..., type:...}, ...]"
    }
  ]
}
```

If you forget to include a `tool_result` for every `tool_use_id`, the next API call fails with an "orphaned tool_use" error. That constraint matters in the next section.

### Parallel Tool Execution

If the model emits three `tool_use` blocks in one response, we [run all three](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/agent/loop.ts) with `Promise.all`. The API expects the next user message to contain a `tool_result` for every `tool_use_id` in the previous assistant turn, in one batch. Running them sequentially would be slower for no benefit. We'll see this pay off big time in Prompt 3 below.

### History Trimming

Each tool call adds two messages to the history (assistant with tool_use, user with tool_result). That's tokens. Left unchecked, history grows until you blow through the model's context window.

`trimHistory` keeps the most recent `MAX_HISTORY_TURNS` (40) messages, but it can only cut at _safe_ boundaries:

```tsx
function trimHistory(messages, cap) {
  if (messages.length <= cap) return messages
  const minDropIndex = messages.length - cap
  for (let i = minDropIndex; i < messages.length; i++) {
    const m = messages[i]
    if (m.role === 'user' && typeof m.content === 'string') {
      return messages.slice(i)
    }
  }
  return messages
}
```

Remember the orphaned tool_use problem? If we cut in the middle of a tool-use/tool-result pair, the next request fails. So we only cut at a plain-text `user` message, because those are always safe split points.

## The Terminal UI

I won't dwell on this since it's not the interesting part, but the REPL itself is in [`src/index.ts`](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/index.ts) and the input rendering lives in [`src/input.ts`](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/input.ts) and [`src/render.ts`](https://github.com/Colo-Codes/project-custom-llm-harness/blob/main/src/render.ts). In short:

- `src/input.ts` uses **raw mode** (`stdin.setRawMode(true)`) to handle keystrokes one at a time, with proper support for arrow keys, UTF-16 surrogate pairs (so emojis don't break), and `string-width` (so emojis take the right number of columns in the highlighted input box).
- `src/render.ts` is basically a one-liner around `cli-markdown` that turns the model's markdown output into ANSI sequences for the terminal (`*bold**` becomes actual **bold**, code blocks get a highlighted background, etc).
- `src/index.ts` is a classic REPL loop: read a line, evaluate it (run the agent), print the reply, loop.

That's the polish. None of it is required for a tool-using agent to work.

## Three Real Runs

Enough theory. Let's look at what the thing actually does. I fed three prompts into the REPL, progressively more interesting: zero tools, one tool, many tools. During these runs I enabled debug logging (`>>> Variable: ...`) so every API response and tool batch is visible.

### Prompt 1: "hi" (no tool use)

The simplest possible interaction. One API call, no tools invoked, straight back to the prompt.

![Prompt 1](./prompt-1-1.png)

Here's what happens:

1. REPL reads `hi` from the input box.
2. `runAgent('hi', [])` starts the spinner.
3. Single POST to the Messages API with `messages: [{ role: 'user', content: 'hi' }]` and the usual `system` + `tools` fields.
4. Response comes back: `stop_reason: "end_turn"`, a single text block ("Hi there! How can I help you today?..."), and usage around 1,115 input tokens and 32 output tokens.
5. Loop sees `end_turn`, extracts the text, returns. No tool handlers run.
6. `renderMarkdown` prints the greeting and the REPL loops back.

**Takeaway:** even a trivial "hi" carries around 1 KB of input tokens because the system prompt and the four tool definitions are sent on every request. That overhead is the price of giving the model the option to use tools (but, as I mentioned before, this [has been improved](https://platform.claude.com/docs/en/agents-and-tools/tool-use/programmatic-tool-calling) by Anthropic).

### Prompt 2: "list files in this directory" (one tool)

Two API calls wrapping one `list_dir` invocation. The canonical one-tool flow.

**Turn 1:** the model asks to call `list_dir`.

![Prompt 2.1](./prompt-2-1.png)

Response comes back with `stop_reason: "tool_use"` and a single `tool_use` block:

```json
{
  "type": "tool_use",
  "id": "toolu_01Ji3bqmtnez61GGyQPdSdfT",
  "name": "list_dir",
  "input": { "path": "." }
}
```

Interestingly, the model emitted _only_ a `tool_use` block here, with no preceding text narration. Whether it narrates is non-deterministic; here it went straight to the call.

**Tool runs:** the loop finds `list_dir` in `toolMap`, calls its handler with `{ path: '.' }`, and prints `[Tool call] list_dir . (12 entries)` to the terminal. The `tool_result` pushed back to the model is a JSON array of those 12 entries.

![Prompt 2.2](./prompt-2-2.png)

**Turn 2:** the model writes the answer.

![Prompt 2.3](./prompt-2-3.png)

Second API call, same `messages` array plus the assistant's tool_use and the user-side tool_result. The model now has the directory listing in context and responds with `stop_reason: "end_turn"` and a markdown answer with two sections: **Directories** (`.claude`, `.git`, `node_modules`) and **Files** (`package.json`, `tsconfig.json`, etc), each with a one-line description.

`renderMarkdown` turns the markdown into ANSI (bold headings, bullets) and prints it.

**Takeaway:** a tool round-trip costs one extra API call _and_ adds both the tool_use block and the (potentially large) tool_result to history for every subsequent turn. The 12-entry JSON payload is cheap. `read_file` on a big file would not be.

### Prompt 3: "Summarise the packages and save to a file" (parallel tools + write)

This is the fun one. The prompt was:

> Write a summary of all the packages used in this project, with their current download stats, and save it to a packages-summary.md file

This exercises almost everything: multi-turn planning, three different tools, **parallel** tool calls via `Promise.all`, and `write_file` with a 1 KB+ markdown payload.

**Turn 1:** `list_dir` to orient.

![Prompt 3.1](./prompt-3-1.png)

The model emits a text block ("Let me start by exploring the project structure to identify the package manager and dependencies.") followed by `tool_use: list_dir { path: '.' }`. Stop reason: `tool_use`. Handler returns the directory listing.

**Turn 2:** `read_file` on `package.json`.

![Prompt 3.3](./prompt-3-3.png)

With the listing in context, the model asks for the manifest. The handler reads the file and returns the raw UTF-8. The model now knows the 5 dependencies and 3 devDependencies by name and version.

**Turn 3:** eight parallel `bash` calls. Here's the interesting bit.

![Prompt 3.5](./prompt-3-5.png)

The response content is a text block ("Now let me fetch the npm download stats for all 8 packages simultaneously.") followed by **eight** `tool_use` blocks in a single assistant turn. One `bash` call per package:

```
curl -s https://api.npmjs.org/downloads/point/last-week/typescript
curl -s https://api.npmjs.org/downloads/point/last-week/@anthropic-ai/sdk
curl -s https://api.npmjs.org/downloads/point/last-week/cli-markdown
curl -s https://api.npmjs.org/downloads/point/last-week/dotenv
curl -s https://api.npmjs.org/downloads/point/last-week/ora
curl -s https://api.npmjs.org/downloads/point/last-week/string-width
curl -s https://api.npmjs.org/downloads/point/last-week/@types/node
curl -s https://api.npmjs.org/downloads/point/last-week/tsx
```

The loop handles this exactly as the parallel-execution code path describes. All eight `execAsync` calls run concurrently via `Promise.all`.

The terminal prints eight `[Tool call] bash ...` lines in interleaved order (whichever curl finishes first logs first). The next user message pushed onto `messages` is a single content array containing eight `tool_result` blocks, each keyed by its `tool_use_id`. If even one were missing, the next API call would reject with an orphaned-tool*use error, which is why the loop only returns \_after* `Promise.all` settles.

**Turn 4:** `write_file` with the assembled markdown.

![Prompt 3.6](./prompt-3-6.png)

![Prompt 3.7](./prompt-3-7.png)

Now the model has the package list, each package's weekly download count, and enough training knowledge to describe what each one does. It emits one more `tool_use` with the full markdown content for `packages-summary.md`. The handler runs `safeResolve`, checks the byte count against `MAX_WRITE_BYTES`, and writes the file.

![Prompt 3.8](./prompt-3-8.png)

**Turn 5:** `end_turn` with the rendered summary.

![Prompt 3.9](./prompt-3-9.png)

Final response: `stop_reason: "end_turn"`, single text block. The model's message confirms the save and then re-renders the key tables inline (Dependencies, Dev Dependencies, Key highlights). `cli-markdown` turns those into ANSI tables with pink headers, highlighted code spans, and an emoji bullet list.

**Takeaways from this run:**

- The model decomposed the task into four distinct phases without being told to. The system prompt nudge "prefer tool use over guessing" is doing real work here. Nothing else told it to run `curl` instead of hallucinating download counts.
- Parallel `tool_use` is free throughput. Eight serial bash calls at around 300 ms each would have been 2.4 s of added latency; running them in parallel keeps the whole turn under a second of tool time.
- Every intermediate artefact (directory listing, `package.json` contents, eight JSON blobs, the full markdown body) is now in history. By Turn 5 this conversation is tens of KB of tokens. `trimHistory` only kicks in past 40 turns, but the per-request cost has already climbed sharply. A reminder that context is not free.

Here’s a video showing how all of this looks like in real life:

![Prompt demo](./prompt-3-video.mp4)

## How to Extend This

If you want to build on top of this (and I hope you do), adding a new tool is almost embarrassingly simple:

1. Create `src/tools/my_tool.ts` exporting `{ definition, handler }`.
2. Register it in `src/tools/index.ts`.
3. That's it. The model sees it on the next request.

A few things I learned about good tool design along the way:

- **Name tools like functions** (`run_tests`, not `tests`).
- **Write a description that states what the tool does, what it returns, and when to use it.** The model reads this exactly like a human reads a docstring.
- **Validate inputs.** The schema is enforced by the API, but bad values inside the schema (e.g. invalid paths) are your handler's responsibility.
- **Return structured output** (JSON) when the result has multiple fields the model might reason about.
- **Fail gracefully.** Prefer returning `{ ok: false, error: ... }` over throwing, unless the input was outright malformed.

If you want to swap models, edit `MODEL` in `src/config.ts`. Smaller cheaper models like Haiku are great for quick iteration; Opus is the smartest (and slowest and priciest).

A natural next step I haven't taken yet is streaming: currently we wait for the full response before rendering. The SDK supports streaming; you'd replace `messages.create` with the streaming variant and render text as it arrives.

## A Safety Checklist

Before pointing a tool-using agent at real code, make sure:

- Your API key lives in `.env.local` and `.env*.local` is in `.gitignore`.
- Filesystem tools resolve paths through `safeResolve` (or an equivalent). **Never** pass model-supplied paths straight to `fs`.
- Write tools have a size cap.
- Shell tools have a timeout and an output cap.
- You understand that `bash` has **no command allowlist** in this project. It can run `git`, it can also run `rm -rf` on anything inside the sandbox. Only point it at projects where that's OK, or add an allowlist or confirmation prompt before enabling it on important repos.

## Closing Thoughts

Building this project changed how I think about AI agents. What used to feel like magic turned out to be a surprisingly short feedback loop: the model emits a structured request, my code runs a function, the model sees the result, and the dance continues until it's done. That’s the special sauce. Just a well-designed API, some careful plumbing, and a lot of thought about what happens when things go wrong.

If you've been using Claude Code (or any other agent) and wondering how it works, I'd genuinely encourage you to build your own tiny version. The whole codebase is on [GitHub](https://github.com/Colo-Codes/project-custom-llm-harness) if you want to fork it and extend it with your own tools.

Once you see the loop from the inside, you start imagining all sorts of agents you could build. Internal company tools, domain-specific assistants, automation for that one annoying workflow you've been putting off for months. The pattern generalises.

And honestly, that's the most rewarding part of this kind of project: the moment something stops feeling like magic and starts feeling like something you could build yourself.

### Further reading

- [Anthropic Tool Use docs](https://docs.anthropic.com/en/docs/build-with-claude/tool-use)
- [Messages API reference](https://docs.anthropic.com/en/api/messages)
- [The source repository](https://github.com/Colo-Codes/project-custom-llm-harness). Every file is small on purpose; reading them straight through is the fastest way to cement the concepts above.

Thanks for reading, and see you next time! 👋
