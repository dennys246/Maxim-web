---
title: Operating modes
description: Maxim's two-axis state model — an awake/sleep processing state and three autonomy levels (planning, supervised, autonomous) with per-level permission bounds.
---

Maxim's behavior is controlled by two independent dimensions: *how much it
processes* (awake or sleeping) and *how much authority it has* (planning,
supervised, or autonomous). Sleep is not a mode — the agent enters it by
calling the `sleep` tool, and wakes automatically when user input arrives.

## The two-axis model

Maxim's state is tracked by two independent axes:

```yaml
MaximState:
  processing_state: awake | sleep                        # Resource usage
  operational_mode: planning | supervised | autonomous   # Action authority
```

1. **Processing state** — `awake` or `sleep`. Determines whether the agent
   loop is running and how many resources it consumes.
2. **Autonomy level** — `planning`, `supervised`, or `autonomous` (set via
   `--autonomy`). Controls permissions: which tools are available, whether
   code execution is allowed, and filesystem access.

A sleeping agent retains its operational mode and wakes automatically when
user input arrives, resuming exactly where it left off.

> **Naming note:** each level has two names, and both are live in the code. The
> operational modes that define permissions and are enforced at dispatch
> (`OperationalMode` in `src/maxim/modes/definitions.py`) are *passive*, *active* and
> *singularity*; the autonomy levels that `--autonomy` takes (`AutonomyLevel` in
> `src/maxim/agents/autonomy.py`) are `planning`, `supervised` and `autonomous`. They
> map one to one: passive is planning, active is supervised, singularity is
> autonomous.

## Autonomy levels

The three operational modes control how much authority Maxim has. Each level
sets a maximum initiative value between 0.0 (fully reactive) and 1.0 (fully
proactive).

| Mode | What it does | Max initiative |
|------|--------------|:--------------:|
| `planning` | Propose actions, wait for approval | 0.3 |
| `supervised` | Act within defined boundaries | 0.7 |
| `autonomous` | Full autonomy, self-correcting | 1.0 |

### Planning

The default mode, and the one the plain CLI agent and `maxim.run()` start in. The
agent observes, understands, and proposes actions without unilateral execution.

- **Max initiative:** 0.3 (mostly reactive)

| Permission | Access |
|------------|--------|
| Workspace (`.maxim_workspace/`) | Always writable — drafts, notes, plans. Since 1.3.7 a linked workspace or subfolder is refused, in every mode |
| CWD files | Read only; proposed edits go to the workspace as drafts. This is the intended limit: the file tools do not enforce it yet ([#1811](https://github.com/dennys246/Maxim/issues/1811), open), and `maxim.run()` can write and read anywhere under the working directory ([#1342](https://github.com/dennys246/Maxim/issues/1342), open) |
| Commands, tests, edits, commits | Refused (since 1.3.1) |
| Code execution | Not allowed |
| Network | Allowed |

Forbidden tools: `execute_file`, `maxim_command`, `request_directory_change`. Since
1.3.1 passive also refuses every tool that acts on the host — `bash`, `edit_file`,
`git_commit`, `run_tests`, `execute_file`, `execute_sandbox_script`,
`request_directory_change`, `internet_access_toggle` and `maxim_command` — at the
moment the tool would run, not only by leaving it out of the prompt.

### Supervised

The agent executes tasks and takes actions within defined boundaries;
significant operations are gated by approval.

- **Max initiative:** 0.7 (proactive within bounds)

| Permission | Access |
|------------|--------|
| Sandbox | Full read/write |
| CWD files | Read + suggest edits (shown for approval) |
| Code execution | Requires approval |
| Network | Allowed |

No forbidden tools (execution gated by approval).

### Autonomous

Full autonomy. The agent decides and acts on its own, self-correcting and
learning continuously. Safety and ethical constraints (the Constitution)
still apply unconditionally.

- **Max initiative:** 1.0 (fully proactive)

| Permission | Access |
|------------|--------|
| Sandbox | Full access including execution |
| CWD files | Full read/write/execute |
| Code execution | Allowed |
| Network | Allowed |

No forbidden tools, full tool access.

### Choosing a level at startup

```bash
# Start in planning mode (default)
maxim --language-model mistral-7b

# Start in supervised mode
maxim --autonomy supervised --language-model mistral-7b

# Time-boxed autonomous mode
maxim --autonomy autonomous --autonomy-duration 600
```

When a timed autonomous window expires, the agent drops back to supervised
automatically.

## Sleep

Sleep is a *processing state*, not a mode. The agent enters sleep by calling
the `sleep` tool. It retains its operational mode but dramatically reduces
processing.

**Awake — full processing:**

- Full LLM processing active
- All tools available (per mode constraints)
- Default Network (orienting, social) enabled
- Video and audio capture running

**Sleep — background only:**

- LLM processing is skipped
- Background tasks run: memory consolidation, pattern extraction
- Only the `respond` tool is available
- Default Network disabled
- Wakes automatically on user input (text, voice, or wake keyword)

Like biological sleep, Maxim's sleep state isn't unconsciousness. It's active
maintenance: consolidating memories, extracting patterns, cleaning up. The
audio monitoring is analogous to the brain's ability to detect your name even
while sleeping.

## Headless mode

When no robot hardware is detected, Maxim automatically enters headless
mode — the full agent loop runs without media capture, motor control, or
Default Network overhead. Detection uses mDNS: if the robot's hostname
doesn't resolve within 5 seconds, Maxim skips the SDK connection and starts
immediately.

Headless mode means:

- Full LLM processing and agent loop active
- CLI input and file-change perception only (no video/audio)
- Default Network disabled (no motor commands)
- Frame/audio capture workers not started
- All bio memory systems active (Hippocampus, ATL, NAc, AG, EC)
- Tools, provenance, and concept memory fully operational

Set `MAXIM_ROBOT_TIMEOUT=5` (seconds) to tune the mDNS timeout for faster
headless startup. The system uses capability detection, not mode flags —
like a biological organism adapting to sensory loss rather than requiring an
explicit switch.

## Switching modes at runtime

You do not have to restart Maxim to change modes.

### Voice commands

- "Maxim sleep" — enter sleep (calls the `sleep` tool)
- "Maxim wake up" — wake from sleep
- "Maxim passive" — switch to passive (`planning`)
- "Maxim active" — switch to active (`supervised`)

"Maxim singularity" is **refused** since 1.3.1, spoken or typed: any audio in the room —
a video, the robot's own speech — could say it. Starting Maxim in a mode deliberately is
unchanged.

### Agent tools

- **`mode_switch`** — switch between operational modes. Logs switches with
  timestamps and reasoning. Since 1.3.1 it refuses a switch into any mode that can
  execute code (today, singularity). Since 1.3.2 it refuses **any** switch that gains
  capability, passive → active included, and still allows lowering. No shipped runtime
  registers this tool yet.
- **`autonomy_level`** — request autonomy changes. Dropping to a more
  restrictive level is always allowed. Requesting *more* autonomy needs a human
  approver, and no shipped runtime attaches one yet: since 1.3.1
  ([#827](https://github.com/dennys246/Maxim/issues/827)) such a request fails with that
  reason instead of waiting forever in a queue nothing reads. The approval surface is
  engine issue [#922](https://github.com/dennys246/Maxim/issues/922).
- **`sleep`** — enter the sleep processing state. The agent wakes
  automatically when user input arrives.

An emergency halt drops the agent to `planning` immediately and pauses
execution until a human resumes it.

## Enforced since 1.3.1

Before 1.3.1 a mode's limits were applied to the prompt only: a tool the mode
excluded still ran if the model named it. 1.3.1 enforces them where tools run, and
closes the ways the agent could raise its own authority. What that buys, and what it
does not:

- **The executor checks the live mode at every tool call** (engine
  [#826](https://github.com/dennys246/Maxim/issues/826)). It refuses the mode's
  forbidden tools, the tools its capabilities exclude, and — in passive — the tools that
  act on the host. Memory, introspection and protocol tools, and tools you register with
  `maxim.register_tool`, work in every mode.
- **The agent cannot put itself into singularity**
  ([#821](https://github.com/dennys246/Maxim/issues/821),
  [#828](https://github.com/dennys246/Maxim/issues/828)). The mode tool and the CLI
  refuse a self-requested switch into any mode that can execute code, and so does the
  spoken phrase.
- **The honest limit in 1.3.1: passive → active was not gated**
  ([#924](https://github.com/dennys246/Maxim/issues/924); the agent's side is closed in
  1.3.2, [below](#since-132-capability-goes-down-not-up)). Active mode runs shell
  and sandbox tools under approval, and a non-interactive run answered every
  confirmation "yes", so an unattended passive agent could switch itself to active and
  act. #924 closed the agent's side in 1.3.2. Since 1.3.5 a non-interactive run's own "yes" is
  a machine approval, not a person's ([#1185](https://github.com/dennys246/Maxim/issues/1185)):
  at SUPERVISED its auto-yes to a confirmation is refused instead of running the action, and a
  headless PLANNING run executes allow-listed tools and refuses anything that needs a person.
  What remains: the in-session approval surface
  ([#922](https://github.com/dennys246/Maxim/issues/922)) is still open.
- **The sandbox runs what was approved, and only inside the sandbox**
  ([#800](https://github.com/dennys246/Maxim/issues/800)–[#802](https://github.com/dennys246/Maxim/issues/802)).
  Python scripts now run at all (the restricted wrapper used to block its own imports);
  containment compares resolved paths and does not follow a symlink out; what runs is
  the content that was approved, not whatever is at the path later. A script that needs
  approval, with no approver attached, does not run. The Python import restrictions are
  defense in depth, not a boundary — the resource limits and the container are. No
  shipped runtime wires the sandbox tools today.
- **A web fetch the model chooses connects only to the public address it checked**
  ([#824](https://github.com/dennys246/Maxim/issues/824)), which closes DNS
  rebinding, and the byte cap now bounds the download itself
  ([#825](https://github.com/dennys246/Maxim/issues/825)). These fetches no longer use
  `HTTP(S)_PROXY`.
- **Tool output reaches the model fenced as untrusted data**
  ([#823](https://github.com/dennys246/Maxim/issues/823)), so a fetched page's own
  "instructions" no longer look like the prompt's. Fencing cannot stop a model from
  choosing to follow injected text.

## Since 1.3.2: capability goes down, not up

- **The agent cannot raise its own capability**
  ([#924](https://github.com/dennys246/Maxim/issues/924),
  [#829](https://github.com/dennys246/Maxim/issues/829)). The `mode_switch` tool refuses any
  switch that gains capability, and a mode request from the robot runtime is honoured only
  if it lowers capability. A mode name with no definition is enforced as passive. One gap is
  recorded: in the robot runtime, a spoken or typed "Maxim active" still sets the state
  manager's mode to active without a capability check, and any audio in the room can say
  it. Tool dispatch enforces the launch grant or the run mode, which that phrase does not
  change.
- **`--operational-mode passive|active|singularity` is the launch grant.** It needs an explicit
  `--mode` and is refused with `--sim`, `--research`, `--benchmark` and `--foundry`.
  Singularity, the mode that executes code, is reachable only this way, and the grant is
  announced on stderr and in the log.
- **Host tools run with a clean environment**
  ([#949](https://github.com/dennys246/Maxim/issues/949)). `bash`, `execute_file`,
  `run_tests`, `git_diff` and `git_commit` see an allowlisted environment (no API keys, no
  `MAXIM_*`, no `SSH_AUTH_SOCK`, no `GIT_*`, no proxies) and run inside the mode's allowed
  directories, with git hooks, fsmonitor and signing disabled. `git_commit` is now opt-in with
  `MAXIM_ALLOW_GIT_COMMIT=1`, like `git_diff` with `MAXIM_ALLOW_GIT_DIFF=1`. The limit:
  these are host tools, not a sandbox. Files you can read stay readable, and a model that can
  write a repository's `.git/config` can still make git run code through its filters
  ([#957](https://github.com/dennys246/Maxim/issues/957)), which is why both git tools are
  opt-in.
- **The internet policy fails closed in more places**
  ([#832](https://github.com/dennys246/Maxim/issues/832),
  [#966](https://github.com/dennys246/Maxim/issues/966)–[#968](https://github.com/dennys246/Maxim/issues/968),
  [#921](https://github.com/dennys246/Maxim/issues/921)). Web search now obeys the policy's
  allow and block lists and its rate limit. An unknown key, an unreadable toggle, a wildcard
  entry, or a domain IDNA 2008 rejects turns the internet off until fixed. A robots.txt that
  cannot be read refuses the fetch, and its redirects are followed for up to five hops with the
  private-address check on each. Downloads check the address they actually dial on every
  redirect. Shared-address space (100.64.0.0/10, used by Tailscale) now counts as private.
  The limit: a download or backend URL carried by a configured proxy is not
  address-checked (the agent's own web fetch never uses a proxy).

## Since 1.3.3: the operator owns the internet switch

- **The agent can only lower internet, and only for its own session**
  ([#1345](https://github.com/dennys246/Maxim/issues/1345)). Through 1.3.2,
  `internet_access_toggle` wrote the operator's saved setting, so an agent running at
  `--autonomy autonomous` could turn internet back on after the operator turned it off, or turn
  it off for every later session. Now the tool can only lower internet for the session it runs
  in, and never writes the setting to disk; asking it to turn internet on is refused unless
  internet is already on. Only the operator turns internet on, with
  `maxim.utils.set_internet_access(True)`. If an agent on 1.3.2 or earlier turned internet off
  in the saved setting, the startup warning names it. The limit
  ([#1399](https://github.com/dennys246/Maxim/issues/1399), open): after the agent turns
  internet off for its session, the prompt still lists the internet tools, and calling them is
  refused.
- **The file tools refuse to write git configuration**
  ([#957](https://github.com/dennys246/Maxim/issues/957)). `write_file`, `edit_file` and the
  sandbox's file writers refuse anything under `.git`, a git directory under another name, and
  your user- and system-level git config. That narrows the git-filter route described above;
  it does not close it, because `bash`, and any code the model runs, can still write there.

## Since 1.3.6: who said it

- **A voice turn can no longer run anything above the voice ceiling without a typed
  confirmation** ([#1729](https://github.com/dennys246/Maxim/issues/1729)). A wake-word turn
  was treated as typed by the operator, so a "yes" from a room mic or a TV approved writes. Voice
  turns are now bound as voice. Single bounded motions and speech still run; anything else needs
  a typed "yes", and with no typed channel attached it is refused at once.
- **Prompt lines say who their words came from**
  ([#1943](https://github.com/dennys246/Maxim/issues/1943)). Voice is tagged
  `[voice, unverified]` and text nobody can attribute `[source unverified]`.
- **A prompt nobody can answer is refused**
  ([#1944](https://github.com/dennys246/Maxim/issues/1944)). With interactive mode off, a
  critical prompt (a plan approval or a safety decision) that gets no answer is refused outside a
  clean simulation, instead of approved by machine. The plan-approval prompt, a PLANNING proposal
  and a SUPERVISED confirmation all follow that rule. Where a default is used because no one
  answered, the tool now says so. In a clean simulation, and with interactive mode on, nothing
  changes. With `--interactive false`, Maxim never reads stdin for a prompt.

## See also

- [Architecture](/concepts/architecture/) — how the agent loop and Default
  Network fit together
- [Memory systems](/memory/overview/) — what the sleep-time consolidation
  works on
- [Installation](/installation/) — CLI flags and first run
- [Modes guide in the pymaxim repo](https://github.com/dennys246/Maxim/blob/main/docs/user/modes-guide.md)
