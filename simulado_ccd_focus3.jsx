import React, { useState, useEffect, useMemo } from "react";

/*  ────────────────────────────────────────────────────────────────
    FOCUS DRILL — Claude Certified Developer · Foundations
    Three weak domains only, higher difficulty (near-miss distractors).
      Agents & Workflows ............... 10
      Prompt & Context Engineering ..... 10
      Tools & MCPs ..................... 10
    ──────────────────────────────────────────────────────────────── */

const C = {
  bg: "#101A1E", panel: "#F4F2EB", ink: "#12191C",
  slate: "#1B3A3E", slateSoft: "#2A5257",
  amber: "#D98A2B", amberSoft: "#F8ECD9",
  sky: "#3E8A9E", skySoft: "#DBEDF1",
  ok: "#2C8064", okSoft: "#DBEEE7",
  no: "#BA4A38", noSoft: "#F7E2DE",
  muted: "#728189",
};

const Q = [
  // ═══════════════════════ AGENTS & WORKFLOWS (10) ═══════════════════════
  {
    d: "Agents & Workflows", pick: 1,
    q: "A pipeline runs five fixed steps in order, but step 3 sometimes needs to pick between two valid extraction strategies based on the document's layout, which varies unpredictably. A teammate proposes rebuilding the whole thing as an autonomous agent. What's the more precise architecture?",
    o: [
      "Keep the workflow and embed a single bounded agentic decision only at step 3, leaving the other four steps deterministic",
      "Convert the whole pipeline to an agent, since any runtime variability means the deterministic parts no longer hold and should be re-decided each run",
      "Keep the workflow fully deterministic and route step 3 to a human every time the layout is ambiguous",
      "Split into two hardcoded workflows, one per strategy, and pick between them with a coin-flip when the layout is unclear",
    ],
    c: [0],
    w: "Only the variable step needs judgement, so scope the agentic decision to step 3 and keep the rest deterministic. Wholesale conversion adds nondeterminism to steps that never needed it, a human gate on every ambiguous doc doesn't scale, and random selection ignores the layout signal meant to drive the choice.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "You've built an agent that must read 40 source documents and produce one cited synthesis. Loading all 40 into one context degrades quality. A colleague suggests raising max_tokens instead of using subagents. Why is the subagent approach still correct?",
    o: [
      "Subagents extract from each document in an isolated context and return compact extracts, so the synthesis context stays clean; max_tokens governs output length and does nothing about the input bloat that caused the degradation",
      "Subagents are faster than a single context, and speed is the actual problem being solved here",
      "Raising max_tokens would work, but subagents are simply the more modern convention",
      "max_tokens can't be raised on this model, so subagents are the only option left",
    ],
    c: [0],
    w: "The degradation comes from cramming 40 documents into one input context; subagents isolate each so synthesis works from compact extracts. max_tokens caps output, not input, so it doesn't touch the cause. The distractors misattribute the fix to speed or convention rather than context isolation.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "A workflow branches on eleven document types with a dedicated code path each. A twelfth type appears with no path, and the team's instinct is to add branch twelve. What most directly signals this should become an agent instead?",
    o: [
      "New document types keep arriving faster than branches can be written and maintained, so the branch count itself is the signal that the path is no longer fully codeable",
      "Twelve branches is simply too many for one file, and the fix is to split the branches across several files",
      "The eleven existing branches are probably buggy, and a rewrite is overdue regardless of the twelfth type",
      "The model tier is too small to handle twelve distinct document types in one workflow",
    ],
    c: [0],
    w: "The tell is that inputs fall outside the codeable path faster than you can enumerate them, which is exactly agent territory. Splitting branches across files is cosmetic, assuming the existing branches are buggy is unfounded, and tier size has nothing to do with a growing branching factor.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "In a manager/subagent hierarchy, the manager is producing worse results than expected. Investigation shows it's doing all the extraction work itself and using subagents only to double-check its output. What's the corrected division of labour?",
    o: [
      "The manager should decompose the goal, delegate the extraction subtasks to specialised subagents, and integrate their results rather than executing the work itself",
      "The manager should keep doing the work but add more subagent reviewers so more checks run in parallel",
      "The manager should stop using subagents entirely and handle everything in one context",
      "The subagents should take over management and the manager should become a reviewer",
    ],
    c: [0],
    w: "A manager decomposes, delegates to specialists, and integrates — the inversion here (manager does the work, subagents review) is the defect. More reviewers doesn't fix a misassigned role, dropping subagents loses the parallelism, and swapping the roles just re-creates the same inversion in reverse.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "You can write down the exact, fixed sequence a task always follows, with no branching or runtime judgement. A teammate argues an agent is more future-proof. Which is the sound choice, and why?",
    o: [
      "A workflow, because a known fixed path is deterministic and cheaper, and reaching for an agent adds nondeterminism and cost you don't need for a path you can already write down",
      "An agent, because it can always be constrained later if latency and cost become a problem in production",
      "A single mega-prompt containing all the steps, since one call is cheaper than orchestrating several",
      "Independent unordered calls, since the steps don't actually need to run in sequence",
    ],
    c: [0],
    w: "A fully known fixed path is the textbook workflow case: deterministic and cheaper. 'Future-proof' agents add nondeterminism you don't need, a mega-prompt can't reliably sequence multi-step work, and unordered calls ignore the required ordering.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "During a Claude Code session, auditing a large dependency tree would flood the main thread with output. One option is to run it inline but ask for terse output; another is to hand it to a subagent. Why is the subagent the idiomatic move?",
    o: [
      "The subagent runs the audit in its own context and returns only the findings, keeping the main thread's context clean, whereas terse-but-inline still spends the main context budget on the noise",
      "The subagent is guaranteed to run faster than an inline audit, which is the real constraint here",
      "Terse inline output would lose information the audit needs, but a subagent preserves all of it in the main thread",
      "Inline auditing isn't supported in Claude Code, so a subagent is the only available path",
    ],
    c: [0],
    w: "The point is context isolation: the subagent contains the noise and hands back a compact result, while terse-inline still consumes the main window. It's not primarily about speed, terse output isn't the tradeoff being weighed, and inline work is perfectly possible — just noisier.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "A hardcoded invoice workflow breaks when a new supplier sends invoices in unpredictable, previously-unseen layouts. Two responses are on the table: enumerate every supplier format as its own branch, or introduce an agent for the variable part. Which is right and why?",
    o: [
      "Introduce an agent for the variable part, because the inputs now fall outside any path you can enumerate ahead of time, and chasing every format with a new branch is a losing race",
      "Enumerate every supplier format as a branch, since a workflow should always be extended to cover each new case as it appears",
      "Raise the model tier, since the breakage is a capability limit rather than an architecture signal",
      "Replace the workflow with one large prompt that describes all supplier formats at once",
    ],
    c: [0],
    w: "Unpredictable, unseen layouts are precisely what you can't pre-enumerate, so the variable part belongs to an agent. Branch-per-format is the losing race the scenario describes, tier isn't the issue, and a mega-prompt can't reliably handle open-ended format variation.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "Your team is hand-rolling state passing, retries, and conditional branching across eight agent steps, and it's turning into unmaintainable spaghetti. What do frameworks like LangGraph, Strands, or PydanticAI actually provide?",
    o: [
      "An orchestration layer with explicit state, graph or typed control flow, and built-in retries, so you stop hand-rolling the plumbing between steps",
      "A fine-tuning process that bakes the eight steps into the model so no orchestration code is needed afterward",
      "A replacement for tool schemas, so tools no longer need to declare their inputs",
      "A managed vector database that stores the intermediate state for retrieval",
    ],
    c: [0],
    w: "These frameworks structure multi-step control flow, state, and recovery — the plumbing you're currently writing by hand. They don't fine-tune the model, tools still need schemas, and they aren't vector stores.",
  },
  {
    d: "Agents & Workflows", pick: 1,
    q: "A task is mostly a fixed sequence, but one late step occasionally requires choosing between two valid approaches based on data the system hasn't encountered before. A teammate wants a fully rigid workflow with a human choosing every time. What's the better design, and what's wrong with the rigid option?",
    o: [
      "A workflow with a small bounded agentic decision at the one variable step; a fully rigid workflow can't make the data-dependent judgement itself, so it offloads it to a human on every run",
      "A fully autonomous agent for all steps, since one variable step means the whole task is inherently agentic",
      "Two separate hardcoded workflows chosen at random, since either approach is valid anyway",
      "The rigid workflow is actually correct, because human judgement is always preferable to an agentic decision",
    ],
    c: [0],
    w: "Scope the agentic decision to the single variable step; the rigid option fails because it structurally can't make the judgement and must interrupt a human every time. Full autonomy over-corrects for one point, random selection ignores the informing data, and 'always prefer a human' doesn't scale for a routine per-run choice.",
  },
  {
    d: "Agents & Workflows", pick: 2,
    q: "Which TWO are legitimate signals that a task should be built as an agent rather than a workflow? (Pick 2)",
    o: [
      "The set of possible inputs is open-ended and can't be fully enumerated as code paths ahead of time",
      "The task requires runtime judgement about which steps to take, based on information only available mid-execution",
      "The task always follows the same fixed sequence of steps with no branching",
      "You want to minimise cost and nondeterminism and can already write the full path down",
    ],
    c: [0, 1],
    w: "Open-ended inputs and genuine mid-run judgement are the two signals that push toward an agent. A fixed sequence with no branching, or a fully writable path chosen to minimise cost and nondeterminism, are exactly the conditions that favour a workflow instead.",
  },

  // ═══════════════════════ PROMPT & CONTEXT ENGINEERING (10) ═══════════════════════
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "Ten turns into a conversation, the model's output format has slowly drifted from the JSON shape you specified at the start. One fix tightens the system prompt; another attaches three few-shot format examples to every user turn. Which addresses this failure type, and why is the other wrong?",
    o: [
      "Tighten and complete the system prompt so the format rule is stated durably; drift across turns traces to an underspecified system prompt, and re-anchoring examples in every user turn is costly and off-target",
      "Attach the three examples to every user turn, since repeated exposure is the only thing that survives a long conversation",
      "Both fixes are equivalent, so pick whichever is less code",
      "Neither works; format drift can only be fixed by lowering the temperature",
    ],
    c: [0],
    w: "Drift signals a system prompt that under-specified the durable rule, so fix it there. Pouring examples into every turn is expensive and treats a system-prompt gap as a per-turn problem, the two fixes aren't equivalent, and temperature doesn't govern format adherence.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "Free-text user input is delimited and labelled as data in your template, but you want a second layer of defence against injection. Beyond delimiting, what is the input-sanitization step, as distinct from cosmetic text cleanup?",
    o: [
      "Strip or neutralise content that imitates your prompt's structure — fake delimiters, role labels, or instruction markers — before the user text enters the prompt",
      "Run a spell-checker and grammar correction so the model reads the request more accurately",
      "Uppercase the user text so your own instructions visually stand out from it",
      "Replace the user text with its hash so no raw content reaches the model",
    ],
    c: [0],
    w: "Sanitization neutralises content that could impersonate your prompt's structure, which is a real injection surface. Spell-checking and uppercasing are cosmetic and change nothing about injection, and hashing destroys the content the model actually needs to process.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "A RAG pipeline embeds entire 30-page documents as single chunks. Retrieval returns the right document, but answers are vague and the context fills instantly. Between chunking smaller and raising the retrieval count, which fixes it, and why is the other counterproductive?",
    o: [
      "Chunk into smaller, semantically coherent passages so retrieval returns focused pieces; raising the retrieval count pulls in even more whole documents, worsening both the vagueness and the budget pressure",
      "Raise the retrieval count so more supporting material is always somewhere in context, which sharpens the answer",
      "Switch to a larger embedding model, since chunk size is downstream of embedding quality",
      "Instruct the model to ignore the irrelevant parts of each document",
    ],
    c: [0],
    w: "Whole-document chunks blunt precision and blow the budget; smaller coherent passages return exactly the relevant material. More whole documents compounds both problems, a bigger embedder doesn't change granularity, and 'ignore the rest' still pays for the rest in tokens.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "A day-long agent session is nearing the context window limit; most old tool outputs are stale but a few decisions and open state must be preserved. Between compacting the history and deleting the system prompt and tool definitions first, which is right?",
    o: [
      "Compact the history — summarise or prune stale turns and tool outputs while preserving decisions and open state; the system prompt and tool definitions are load-bearing and must stay",
      "Delete the system prompt and tool definitions first, since they're the largest single blocks and freeing them buys the most room",
      "Raise max_tokens so the history has more room to keep accumulating",
      "Raise the temperature so the model produces shorter replies and the history grows more slowly",
    ],
    c: [0],
    w: "Compaction targets exactly the stale material while keeping what still matters. The system prompt and tool definitions are structural — deleting them breaks the agent — max_tokens governs output not history, and temperature doesn't manage the window.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "The single most important instruction is buried in the middle of six paragraphs of background, and the model keeps missing it. Between repositioning it and repeating it more often in the middle, which is the more reliable fix?",
    o: [
      "Move the critical instruction to the start or end of the prompt, where models attend most reliably, and trim the unnecessary background",
      "Add the instruction a second time in the middle so it appears more often within the background",
      "Duplicate all six background paragraphs so the instruction gets more total surrounding context",
      "Lower the temperature so the model reads the middle of the prompt more carefully",
    ],
    c: [0],
    w: "Long inputs are attended to least reliably in the middle, so critical instructions belong at the start or end with the fluff trimmed. Repeating it mid-prompt or duplicating background doesn't fix the positional weakness, and temperature has no effect on positional attention.",
  },
  {
    d: "Prompt & Context Engineering", pick: 2,
    q: "Which TWO are output constraints, as opposed to few-shot examples or background context? (Pick 2)",
    o: [
      "A maximum word count plus a required set of JSON fields the response must contain",
      "A rule that the response omit any preamble and begin directly with the answer",
      "Three worked input-output pairs shown before the real task",
      "A paragraph explaining the company's mission to give the model context",
    ],
    c: [0, 1],
    w: "A word cap with required fields, and a no-preamble rule, both constrain the shape of the output directly. Worked pairs are few-shot examples, and a mission-statement paragraph is background context — neither constrains output form.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "User-submitted text is concatenated straight into your prompt template and sometimes overrides your instructions. You want the most durable prompt-layer defence. Between separating trusted instructions into the system prompt and just asking users not to include instructions, which holds up?",
    o: [
      "Keep trusted instructions in the system prompt, separate from user content, and delimit the user text clearly as data",
      "Add a polite note in the template asking users not to embed instructions in their text",
      "Truncate all user input to a short fixed length so injected instructions can't fit",
      "Lower the temperature so the model is less likely to follow the injected instructions",
    ],
    c: [0],
    w: "Separating trusted instructions into the system prompt and delimiting user text as data are enforceable structural defences. A polite request is unenforceable, blanket truncation mangles legitimate input, and temperature doesn't govern instruction-following priority.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "Two independent subagents each need the same large reference document to do their separate parts, but their intermediate reasoning must not bleed into each other. What context arrangement fits?",
    o: [
      "Give each subagent its own isolated context that includes the shared reference, so their intermediate reasoning never crosses over",
      "Run both subagents in one shared context so they can see each other's reasoning as it develops",
      "Give the document to one subagent and have it summarise the whole thing verbally to the other",
      "Skip the document for both and let them reason from general knowledge",
    ],
    c: [0],
    w: "Isolated contexts each holding the shared reference give both subagents the source without their reasoning bleeding together. A single shared context defeats the isolation, verbal summarisation loses fidelity, and dropping the document abandons the actual source material.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "Your instruction says 'be concise,' but responses stay long. Between replacing the adjective with a concrete constraint and repeating the word 'concise' for emphasis, which is more likely to work, and why?",
    o: [
      "Replace the vague adjective with a specific, checkable constraint like a maximum sentence or word count, giving the model something precise to satisfy",
      "Repeat 'concise' several times in the same instruction so the model weights it more heavily",
      "Remove the instruction entirely, since vague adjectives never influence length",
      "Switch to a higher model tier without changing the instruction",
    ],
    c: [0],
    w: "A concrete constraint gives the model an unambiguous target, unlike an adjective open to interpretation. Repetition of a vague word adds no precision, removing the instruction abandons the goal, and a tier swap doesn't fix an under-specified constraint.",
  },
  {
    d: "Prompt & Context Engineering", pick: 1,
    q: "An agent's context holds the full text of 12 earlier tool responses, most now irrelevant to the current step, and answer quality is degrading. Between pruning the stale outputs and keeping them all in case they're needed later, which is the right context-management move?",
    o: [
      "Prune the stale tool outputs, keeping only what's still relevant to the current step, to reclaim budget and cut the noise degrading quality",
      "Keep all 12 in place, since removing any tool output risks losing something the agent might need eventually",
      "Add a 13th tool call to compensate for the degraded quality",
      "Switch to a smaller model so the existing context fits more comfortably",
    ],
    c: [0],
    w: "Pruning stale, irrelevant outputs directly addresses both budget pressure and noise-driven degradation. Keeping everything indefinitely is what caused the problem, adding another call adds more clutter, and a smaller model just shrinks the room without removing the noise.",
  },

  // ═══════════════════════ TOOLS & MCPs (10) ═══════════════════════
  {
    d: "Tools & MCPs", pick: 1,
    q: "An agent calls a search tool far more often than a create tool, even when creation is the intent, and their descriptions overlap heavily. Between rewriting the descriptions with exclusion conditions and reordering the tools so create is listed first, which is the real fix?",
    o: [
      "Rewrite each description to state its distinct purpose and when NOT to use it, since Claude selects on the description and an exclusion condition resolves most wrong-tool bugs",
      "List the create tool first, since the model tends to prefer whichever tool appears earlier in the list",
      "Give each tool a richer, strongly-typed input schema so the model has more signal to tell them apart",
      "Remove the search tool so the create tool is chosen by default",
    ],
    c: [0],
    w: "Claude matches on the description, so overlapping descriptions cause the wrong pick and an explicit exclusion condition fixes it. List order isn't the lever, a richer schema helps with how to call a tool not whether to pick it, and deleting a tool drops a capability.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "One tool queries your internal database from the backend; another reads the text a user has highlighted in their browser tab. What determines where each executes, and why can't both be server-side?",
    o: [
      "Execution follows where the data lives: backend data is server-side, but live in-browser selection only exists on the client, so the highlight reader must run client-side",
      "Both must be server-side, since tools always execute on the server that hosts the agent and browser state is fetched over an API",
      "Both are built-in tools, so execution location is fixed by Anthropic",
      "The only real difference is the schema format each tool declares",
    ],
    c: [0],
    w: "The execution boundary follows the data: a server can't see the user's in-page selection, so that tool has to run client-side, while backend data stays server-side. There's no API that hands the live browser selection to a server, this isn't a built-in vs custom distinction, and it isn't a schema difference.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "In an agent harness, a wire-transfer tool must never fire on the model's decision alone. Between an approval pattern in the harness and a firm system-prompt paragraph about the gravity of transfers, which actually gates the action?",
    o: [
      "An approval pattern where the harness intercepts the call and requires explicit confirmation before dispatching it, gating the action outside the model's discretion",
      "A firm system-prompt paragraph explaining the gravity of transfers so the model reliably self-restricts",
      "Renaming the tool to something less inviting so the model is less likely to call it",
      "Lowering the temperature on any call that mentions money",
    ],
    c: [0],
    w: "A harness-level approval pattern gates dispatch outside the model's discretion, which is what 'never on the model's say-so alone' requires. Prompt guidance is probabilistic and bypassable, a tool name doesn't gate execution, and temperature doesn't either.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "An MCP server should offer users a named, parameterised 'weekly-report' template they invoke on demand. Which primitive is this, and how does it differ from a tool?",
    o: [
      "A prompt — a named, parameterised template the user invokes; a tool is an action the model decides to call, not something the user triggers by name",
      "A tool, since anything a user triggers by name is by definition an action the server performs on their behalf",
      "A resource, since a report template is readable reference content the model pulls in",
      "A transport, since invoking it on demand is a matter of how the client and server communicate",
    ],
    c: [0],
    w: "Named, parameterised, user-invoked templates are MCP prompts; tools are model-invoked actions, so the 'user triggers it' framing doesn't make it a tool. Resources are passive readable data, and a transport is the communication channel, not a template.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "An MCP server exposes a large static company glossary the model should read into context when relevant, without invoking an action to fetch it each time. Which primitive fits, and why not a tool?",
    o: [
      "A resource — readable reference data the model pulls into context; a tool represents an action, not passive reference content the model reads on demand",
      "A tool, since any content the model uses must be fetched through an explicit tool call",
      "A prompt, since the glossary is a reusable template the user invokes",
      "A transport setting, since exposing content is a matter of the communication channel",
    ],
    c: [0],
    w: "Resources are the primitive for readable reference data pulled into context, which is exactly a static glossary. Not everything the model uses requires a tool call, a glossary isn't a user-invoked template, and a transport is the channel, not the content.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "You need current exchange rates in Claude's answers. A maintained internal MCP server already provides this and other teams use it. Between connecting that server and writing your own custom tool, which is right, and what's the cost of connecting?",
    o: [
      "Connect the maintained server and spend your effort elsewhere; the cost is that its tool definitions load into your context whether or not they're used",
      "Write your own custom tool, since controlling the schema end-to-end and avoiding a network dependency is always preferable to a shared server",
      "Paste today's rates into the system prompt each morning so no server or tool is needed",
      "Build it as a Skill instead, since a Skill can serve live exchange-rate data",
    ],
    c: [0],
    w: "A maintained shared server is the reuse case; connect it and accept that its definitions load into context regardless of use. 'Custom is always better' ignores maintenance cost, pasted rates go stale immediately, and a Skill is instructions, not a live data feed.",
  },
  {
    d: "Tools & MCPs", pick: 2,
    q: "Two tools both described as 'retrieving information' cause frequent wrong-tool calls. Which TWO changes address the root cause? (Pick 2)",
    o: [
      "Add to each description a clear statement of when NOT to use it",
      "Rewrite each description so it states a distinct, non-overlapping purpose",
      "Give each tool a more distinctive, strongly-typed input schema so the model can tell them apart",
      "Increase the model tier so it reasons more carefully about which tool to pick",
    ],
    c: [0, 1],
    w: "Claude selects on the description, so exclusion conditions and distinct non-overlapping purposes both attack the root cause. A differing input schema helps with how to call a tool, not which to pick, and a bigger tier doesn't compensate for descriptions that genuinely overlap.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "A security-scanning MCP server must be deployed to every developer's Claude Code installation across the whole organisation, centrally governed. Which transport and scope fit, and why not local?",
    o: [
      "HTTP transport at Enterprise scope through managed settings, because an org-wide mandate is centrally governed; local scope is per-developer and can't guarantee every install has it",
      "stdio at Local scope, installed once on each machine and shared informally so each developer keeps their own copy",
      "HTTP at Project scope via .mcp.json, so the whole organisation inherits it from one repository",
      "stdio or HTTP at Local scope, whichever each developer prefers",
    ],
    c: [0],
    w: "An org-wide mandate is an Enterprise-scope, HTTP deployment through managed settings, which is centrally enforced. Local scope is per-developer and can't guarantee coverage, and project scope only reaches one team's repo, not the whole organisation.",
  },
  {
    d: "Tools & MCPs", pick: 1,
    q: "A personal SQLite inspection tool you only ever run on your own laptop, with no one else needing it. Which transport and scope fit, and why not Enterprise?",
    o: [
      "stdio at Local scope, because it's a personal same-machine tool; Enterprise managed settings are for org-wide mandates, which this isn't",
      "HTTP at Enterprise scope, so it's centrally governed and consistently available to you across every environment",
      "HTTP at Project scope via .mcp.json, so your team inherits it",
      "HTTP at Local scope, since HTTP is required for any MCP server",
    ],
    c: [0],
    w: "A personal, same-machine tool is stdio at local scope. Enterprise is for org-wide mandates you don't have here, project scope shares with a team that doesn't need it, and HTTP isn't required — stdio is the fit for a local subprocess.",
  },
  {
    d: "Tools & MCPs", pick: 2,
    q: "You're choosing between the MCP primitives for three needs: a model-invoked action, readable reference data, and a user-invoked template. Which TWO pairings are correct? (Pick 2)",
    o: [
      "A model-invoked action → a tool",
      "A user-invoked, named, parameterised template → a prompt",
      "Readable reference data the model pulls in → a transport",
      "A user-invoked template → a resource",
    ],
    c: [0, 1],
    w: "Tools are model-invoked actions and prompts are user-invoked parameterised templates — both correct. Readable reference data is a resource, not a transport (which is the communication channel), and a user-invoked template is a prompt, not a resource.",
  },
];

// ── util ──
function shuffle(a) {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
function shuffleOpts(q) {
  const order = shuffle(q.o.map((_, i) => i));
  return { ...q, o: order.map((i) => q.o[i]), c: q.c.map((x) => order.indexOf(x)) };
}
function eq(a, b) {
  if (a.length !== b.length) return false;
  const sa = [...a].sort(), sb = [...b].sort();
  return sa.every((v, i) => v === sb[i]);
}

const DOMAINS = ["Agents & Workflows", "Prompt & Context Engineering", "Tools & MCPs"];

export default function App() {
  const [started, setStarted] = useState(false);
  const [deck, setDeck] = useState([]);
  const [idx, setIdx] = useState(0);
  const [sel, setSel] = useState([]);
  const [checked, setChecked] = useState(false);
  const [results, setResults] = useState([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Spectral:wght@600;700;800&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap";
    document.head.appendChild(l);
    return () => document.head.removeChild(l);
  }, []);

  const begin = () => {
    setDeck(shuffle(Q).map(shuffleOpts));
    setStarted(true); setIdx(0); setSel([]); setChecked(false); setResults([]); setDone(false);
  };

  const total = deck.length;
  const cur = deck[idx];

  const toggle = (i) => {
    if (checked) return;
    if (cur.pick === 1) setSel([i]);
    else setSel((p) => p.includes(i) ? p.filter((x) => x !== i) : p.length < cur.pick ? [...p, i] : p);
  };
  const check = () => {
    if (sel.length !== cur.pick) return;
    setChecked(true);
    setResults((r) => [...r, { correct: eq(sel, cur.c), d: cur.d }]);
  };
  const next = () => {
    if (idx + 1 >= total) setDone(true);
    else { setIdx(idx + 1); setSel([]); setChecked(false); }
  };

  const score = results.filter((r) => r.correct).length;
  const isCorrect = checked && eq(sel, cur.c);

  const byDomain = useMemo(() => {
    const m = {};
    results.forEach((r) => {
      if (!m[r.d]) m[r.d] = { c: 0, t: 0 };
      m[r.d].t++; if (r.correct) m[r.d].c++;
    });
    return m;
  }, [results]);

  const shell = {
    minHeight: "100vh", background: C.bg,
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
    display: "flex", flexDirection: "column", alignItems: "center",
    padding: "clamp(16px,4vw,44px)", boxSizing: "border-box",
  };
  const card = {
    width: "100%", maxWidth: 760, background: C.panel, color: C.ink,
    borderRadius: 4, padding: "clamp(24px,4vw,44px)", boxSizing: "border-box",
    boxShadow: "0 30px 80px rgba(0,0,0,.5)", borderTop: `3px solid ${C.amber}`,
  };
  const eyebrow = {
    fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, letterSpacing: 3,
    textTransform: "uppercase", color: C.amber, fontWeight: 600,
  };

  // ── HERO ──
  if (!started) {
    return (
      <div style={shell}>
        <div style={{ width: "100%", maxWidth: 760, marginBottom: 22 }}>
          <div style={eyebrow}>Focus Drill · Weak Domains</div>
          <div style={{ fontFamily: "'Spectral', serif", fontWeight: 800, color: C.panel, fontSize: "clamp(28px,6vw,46px)", lineHeight: 1.05, marginTop: 6 }}>
            Claude Certified Developer
          </div>
          <div style={{ fontFamily: "'Spectral', serif", fontWeight: 600, color: C.amber, fontSize: "clamp(18px,3vw,24px)", fontStyle: "italic" }}>
            Hard mode · near-miss distractors
          </div>
        </div>
        <div style={card}>
          <p style={{ fontSize: 15.5, lineHeight: 1.65, color: "#3a4453", marginTop: 0 }}>
            {Q.length} scenario questions across the three domains where you've slipped.
            The distractors here are deliberately close to the correct answer, so each one
            turns on a single load-bearing distinction rather than an obvious tell.
          </p>

          <div style={{ ...eyebrow, marginTop: 26, marginBottom: 12, color: C.slate }}>Coverage</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
            {DOMAINS.map((d) => {
              const n = Q.filter((q) => q.d === d).length;
              return (
                <div key={d} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: "0 0 210px", fontSize: 13, fontWeight: 600, color: C.slate }}>{d}</div>
                  <div style={{ flex: 1, height: 22, background: "#E7E3D8", borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ width: "100%", height: "100%", background: `linear-gradient(90deg,${C.slate},${C.sky})` }} />
                  </div>
                  <div style={{ flex: "0 0 44px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: C.slate, fontWeight: 600 }}>
                    {n}q
                  </div>
                </div>
              );
            })}
          </div>

          <button onClick={begin} style={{
            width: "100%", marginTop: 30, padding: "16px", borderRadius: 3, border: "none",
            background: C.slate, color: C.panel, fontSize: 15, fontWeight: 700, cursor: "pointer",
            fontFamily: "'IBM Plex Sans', sans-serif", letterSpacing: .3,
          }}>
            Start drill →
          </button>
          <p style={{ fontSize: 12, color: C.muted, marginTop: 14, marginBottom: 0, textAlign: "center" }}>
            Questions and options are shuffled. Progress isn't saved — reloading restarts.
          </p>
        </div>
      </div>
    );
  }

  // ── RESULTS ──
  if (done) {
    const pct = Math.round((score / total) * 100);
    const pass = pct >= 72;
    return (
      <div style={shell}>
        <div style={{ width: "100%", maxWidth: 760, marginBottom: 22 }}>
          <div style={eyebrow}>Final Result</div>
          <div style={{ fontFamily: "'Spectral', serif", fontWeight: 800, color: C.panel, fontSize: "clamp(26px,5vw,40px)", lineHeight: 1.05, marginTop: 6 }}>
            Drill complete
          </div>
        </div>
        <div style={card}>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-end" }}>
            <div>
              <div style={{ ...eyebrow, color: C.slate }}>Score</div>
              <div style={{ fontFamily: "'Spectral', serif", fontSize: "clamp(56px,13vw,88px)", fontWeight: 800, lineHeight: 1, color: pass ? C.ok : C.no }}>
                {pct}<span style={{ fontSize: ".4em", color: C.muted }}>%</span>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: pass ? C.ok : C.no }}>
                {pass ? "Above the 72% cut line" : "Below the 72% cut line"}
              </div>
            </div>
            <div style={{ borderLeft: `1px solid #D8D3C6`, paddingLeft: 24 }}>
              <div style={{ ...eyebrow, color: C.muted }}>Raw</div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 26, fontWeight: 600, color: C.slate }}>
                {score}/{total}
              </div>
            </div>
          </div>

          <div style={{ ...eyebrow, color: C.slate, marginTop: 32, marginBottom: 14 }}>By domain</div>
          {DOMAINS.filter((d) => byDomain[d]).map((d) => {
            const v = byDomain[d];
            const p = Math.round((v.c / v.t) * 100);
            const good = p >= 72;
            return (
              <div key={d} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 }}>
                  <span style={{ fontWeight: 600, color: C.slate }}>{d}</span>
                  <span style={{ color: good ? C.ok : C.no, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace" }}>{v.c}/{v.t}</span>
                </div>
                <div style={{ height: 9, background: "#E7E3D8", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ width: `${p}%`, height: "100%", background: good ? C.ok : C.no }} />
                </div>
              </div>
            );
          })}

          <button onClick={begin} style={{
            width: "100%", marginTop: 26, padding: "15px", borderRadius: 3, border: "none",
            background: C.slate, color: C.panel, fontSize: 15, fontWeight: 700, cursor: "pointer",
          }}>
            Retake drill
          </button>
        </div>
      </div>
    );
  }

  // ── QUESTION ──
  return (
    <div style={shell}>
      <div style={{ width: "100%", maxWidth: 760, marginBottom: 18, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={eyebrow}>{cur.d}</div>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: C.panel, fontWeight: 600 }}>
          {String(idx + 1).padStart(2, "0")} / {total}
        </div>
      </div>

      <div style={card}>
        <div style={{ height: 4, background: "#E7E3D8", borderRadius: 2, overflow: "hidden", marginBottom: 24 }}>
          <div style={{ width: `${((idx + (checked ? 1 : 0)) / total) * 100}%`, height: "100%", background: `linear-gradient(90deg,${C.amber},${C.sky})`, transition: "width .4s" }} />
        </div>

        <h2 style={{ fontFamily: "'Spectral', serif", fontSize: "clamp(18px,2.8vw,23px)", fontWeight: 700, lineHeight: 1.38, margin: "0 0 6px", color: C.slate }}>
          {cur.q}
        </h2>
        {cur.pick > 1 && (
          <div style={{ fontSize: 12.5, color: C.amber, fontWeight: 700, marginBottom: 12, fontFamily: "'IBM Plex Mono', monospace" }}>
            PICK {cur.pick} · selected {sel.length}
          </div>
        )}
        {cur.pick === 1 && <div style={{ height: 14 }} />}

        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {cur.o.map((opt, i) => {
            const s = sel.includes(i);
            const right = cur.c.includes(i);
            let bg = "#fff", bd = "#DAD5C8", fg = C.ink, mk = null;
            if (!checked && s) { bg = C.skySoft; bd = C.sky; }
            if (checked && right) { bg = C.okSoft; bd = C.ok; fg = "#1c5a46"; mk = "✓"; }
            if (checked && s && !right) { bg = C.noSoft; bd = C.no; fg = C.no; mk = "✗"; }
            return (
              <button key={i} onClick={() => toggle(i)} disabled={checked} style={{
                display: "flex", alignItems: "flex-start", gap: 12, textAlign: "left",
                background: bg, border: `1.5px solid ${bd}`, color: fg, borderRadius: 3,
                padding: "13px 15px", fontSize: 14.5, fontWeight: 500, lineHeight: 1.5,
                cursor: checked ? "default" : "pointer", fontFamily: "'IBM Plex Sans', sans-serif",
              }}>
                <span style={{
                  flexShrink: 0, width: 24, height: 24, marginTop: 1,
                  borderRadius: cur.pick > 1 ? 4 : "50%",
                  border: `1.5px solid ${s || (checked && right) ? bd : "#C3BDAF"}`,
                  background: (checked && right) ? C.ok : (checked && s && !right) ? C.no : s ? C.sky : "#fff",
                  color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 13, fontWeight: 700,
                }}>
                  {mk || (s && !checked ? "•" : "")}
                </span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        {checked && (
          <div style={{
            marginTop: 18, padding: "15px 17px", borderRadius: 3,
            background: isCorrect ? C.okSoft : C.noSoft,
            borderLeft: `3px solid ${isCorrect ? C.ok : C.no}`,
          }}>
            <div style={{ fontWeight: 700, fontSize: 13.5, color: isCorrect ? "#1c5a46" : C.no, marginBottom: 5, fontFamily: "'IBM Plex Mono', monospace", letterSpacing: 1, textTransform: "uppercase" }}>
              {isCorrect ? "Correct" : "Incorrect"}
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.6, color: "#333" }}>{cur.w}</div>
          </div>
        )}

        <div style={{ marginTop: 22 }}>
          {!checked ? (
            <button onClick={check} disabled={sel.length !== cur.pick} style={{
              width: "100%", padding: "15px", borderRadius: 3, border: "none",
              background: sel.length === cur.pick ? C.slate : "#C3BDAF", color: C.panel,
              fontSize: 15, fontWeight: 700, cursor: sel.length === cur.pick ? "pointer" : "not-allowed",
            }}>
              Check answer
            </button>
          ) : (
            <button onClick={next} style={{
              width: "100%", padding: "15px", borderRadius: 3, border: "none",
              background: C.amber, color: C.ink, fontSize: 15, fontWeight: 700, cursor: "pointer",
            }}>
              {idx + 1 >= total ? "See final result →" : "Next question →"}
            </button>
          )}
        </div>
      </div>

      <div style={{ marginTop: 14, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: C.muted }}>
        correct: {score} · remaining: {total - idx - (checked ? 1 : 0)}
      </div>
    </div>
  );
}
