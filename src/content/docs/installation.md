---
title: Installation
description: Requirements, pip installation, optional extras, and your first run of Maxim.
---

Maxim is a bio-inspired cognitive architecture. This page covers what you need to run it, how to install it, and how to launch it for the first time. Once installed, see [Configuration](/configuration/) to set up your instance and the [CLI Reference](/reference/cli/) for the full command surface.

## Requirements

- **Python 3.10+**
- **Hardware:** Reachy Mini robot (optional — runs in headless mode without one)
- **RAM:** 4GB minimum (8GB+ for larger LLMs)
- **GPU:** Optional. Metal (macOS) or CUDA (Linux) supported
- **Network:** Same LAN as Reachy Mini for device discovery (if using robot)

:::caution[Blackwell GPU Note]
RTX 50-series (Blackwell) GPUs have a known GStreamer/CUDA incompatibility. Maxim auto-detects this and falls back to CPU mode. You can force CPU mode manually with `CUDA_VISIBLE_DEVICES=""`.
:::

## Installation

1. **Install from PyPI**

   ```sh
   pip install pymaxim
   ```

   The package is called `pymaxim` on PyPI, but you import it as `maxim`.

2. **Add LLM support** (pick one or more)

   ```sh
   # Local LLM via llama.cpp
   pip install 'pymaxim[llm-llama]'

   # Claude (Anthropic)
   pip install 'pymaxim[llm-anthropic]'

   # OpenAI / GPT
   pip install 'pymaxim[llm-openai]'
   ```

3. **Pick a model.**

   **Local model** — Maxim downloads the GGUF and caches it in `~/.maxim/`, but since 1.3.3
   only with your consent, on every path:

   ```sh
   maxim --list-models              # see available models + download status
   maxim --llm mistral-7b           # at a terminal, asks before downloading (~4GB for Mistral 7B Q4_K_M)
   ```

   Anywhere it cannot ask (a notebook, CI, a headless box) nothing downloads until you grant it.
   `maxim config set llm.auto_download true` is a standing grant that every path reads;
   `--auto-download` or `MAXIM_AUTO_DOWNLOAD_MODELS=1` grants it for one run. An explicit
   `MAXIM_AUTO_DOWNLOAD_MODELS=0` overrides a config `true`. To fetch one yourself, call
   `maxim.download_model(name)` or run `python -m maxim.models.download --llm <profile>`.

   **Cloud model** — export a provider key and Maxim auto-enables cloud dispatch; no extra flags required:

   ```sh
   export ANTHROPIC_API_KEY="sk-ant-..."
   maxim --language-model claude-sonnet
   ```

**Developer install:** To work on Maxim itself, clone the repo and use `pip install -e '.[test]'` instead.

## Optional Extras

| Extra | Install Command | What It Enables |
| --- | --- | --- |
| TTS | `pip install 'pymaxim[tts]'` | Text-to-speech (Piper TTS; synthesis works since 1.3.3, not in 1.3.2) |
| Semantic | `pip install 'pymaxim[semantic]'` | Neural similarity (SentenceTransformer) |
| Torch LLM | `pip install 'pymaxim[llm-torch]'` | PyTorch transformers backend |
| YOLOv8 | `pip install 'pymaxim[yolo]'` | YOLOv8 vision engine via Ultralytics (AGPL-3.0). Default engine is RTMDet-m (Apache 2.0) |
| Reachy | `pip install 'pymaxim[reachy]'` | Reachy Mini robot support — see the [Reachy Mini guide](/guides/reachy-mini/) |
| Console | `pip install 'pymaxim[console]'` | The local Console backend, `maxim serve`, with its live stream (`/ws`) since 1.3.3 — see the [CLI reference](/reference/cli/#console-server) |
| Sign | `pip install 'pymaxim[sign]'` | Signing and verifying substrate bundles — see [the Oasis](/guides/oasis/#signing-a-release) |

## First Run (No Robot)

Run `maxim` with no arguments to open the Rich interactive menu. Browse available campaigns, pick a recent session, or jump into a mode:

```sh
maxim
```

Or launch exploration mode directly:

```sh
maxim --mode exploration
```

From here, configure your instance with [`maxim config`](/configuration/) and explore the rest of the command surface in the [CLI Reference](/reference/cli/).

## Upgrading to 1.3.6

```bash
pip install --upgrade pymaxim
```

1.3.6 makes the agent's prompt say who each line's words came from: a person typing at this
machine, a voice heard in the room, a tool, or a simulation. Words nobody can vouch for are
labelled unverified. A voice turn can no longer run anything above the voice ceiling without a
typed "yes", and with interactive mode off a critical prompt that nobody answers is refused
instead of approved by default. Sim reports carry a sealed run-evidence stamp. It carries no new
behavioural claim. Seven changes break on purpose, so read the breaking changes first. If you are
coming from 1.3.4 or earlier, read [upgrading to 1.3.5](#upgrading-to-135) as well.

### Breaking changes

Each of these is marked in the
[changelog](https://github.com/dennys246/Maxim/blob/v1.3.6/CHANGELOG.md), with its migration.

- **`--cloud-lane` accepts only `large`** ([#1781](https://github.com/dennys246/Maxim/issues/1781)).
  `medium` or `small`, or a stale exported `MAXIM_CLOUD_LANE_MEDIUM_MODEL` /
  `MAXIM_CLOUD_LANE_SMALL_MODEL`, refuses the run (exit 2). **Migrate:** use
  `--cloud-lane large <model>`, `--llm <cloud-model>` or `--cloud-fallback <model>`, and unset the
  old variables.
- **`simulation_generator.generate_scenario` and `GenerateScenarioTool` take the router to use
  and a required `role=`**; the old `llm_profile=` argument is gone. **Migrate:** build a router
  and pass it, for example `generate_scenario(description, llm=router, role=CallRole.AGENT)`.
- **With interactive mode off, a critical prompt nobody answers is refused outside a clean
  simulation** ([#1944](https://github.com/dennys246/Maxim/issues/1944); see
  [a prompt nobody can answer](#a-prompt-nobody-can-answer)). `RequestInteractionTool(...)`,
  `build_tool_registry(...)` and `SimulationBridge(...)` take a required keyword-only
  `approval_exempt: bool`. **Migrate:** pass `True` only for a throwaway simulation agent with
  no person's channel and no hardware.
- **`SimulationBridge(...)` and the narrator source also take a required keyword-only
  `loop_slot=`**, a `LoopSlot` or `NoRunEvidence(reason)`; anything else is a `TypeError`
  ([#1944](https://github.com/dennys246/Maxim/issues/1944)).
- **`ActionFollowup(...)` needs `query_origin=`, and `provenance_of(source)` and
  `stored_percept_text(...)` need `origin=`**
  ([#1943](https://github.com/dennys246/Maxim/issues/1943)). **Migrate:** pass the origin of the
  request the follow-up answers (`InputSource.UNKNOWN` when you cannot say; it is labelled
  unverified), and the percept's `origin`.
- **Held inputs and the context pool carry origins**
  ([#1943](https://github.com/dennys246/Maxim/issues/1943)). **Migrate:** pass who said each held
  input as `LLMWorker.submit_context(deferred_input_origins=[...])`, and who said a conversation
  turn as `ContextPool.add_conversation_turn(..., user_origin=...)`; an unnamed one renders
  `[source unverified]`.
- **`AutonomyController(...)` and `AutonomyController.from_dict(...)` take required
  `tool_resolver=` and `voice_max_actions_per_minute=`, and its verdict methods a required
  `origin=`.** `make_text_percept` and `PerceptionAgent.process_observation` take a required
  `origin=`, and an `Agent` or `MaximAgent` subclass that overrides `publish_arrival` and calls
  `super().publish_arrival(...)` must pass `origin=`, or it raises `TypeError`
  ([#1729](https://github.com/dennys246/Maxim/issues/1729)). **Migrate:** pass
  `tool_resolver=ToolResolver(registry)` (from `maxim.runtime.tool_policy`; `UNBOUND_TOOL_RESOLVER`
  gates every tool) and an `InputSource` as `origin=`. A third-party tool whose effect includes
  `ACTUATE` is gated on voice turns unless its class declares `bounded_actuation = True`.

**Two steps for operators:**

- **If you set `OPENAI_BASE_URL` or `ANTHROPIC_BASE_URL` on purpose**, move the endpoint to
  `base_url` on the provider entry in `llm.json`
  ([#1913](https://github.com/dennys246/Maxim/issues/1913)). An OpenAI or Anthropic provider
  with no `base_url` now always dials the SDK's default endpoint.
- **Restart a leader's LLM server** that was started by hand or by an older Maxim, so a second
  request queues instead of truncating a stream
  ([#1609](https://github.com/dennys246/Maxim/issues/1609)).

### Security

**No new security advisory ships with 1.3.6.** Read the Security section of the
[changelog](https://github.com/dennys246/Maxim/blob/v1.3.6/CHANGELOG.md) first. In short:

- **A voice turn can no longer run anything above the voice ceiling without a typed
  confirmation** ([#1729](https://github.com/dennys246/Maxim/issues/1729)). A wake-word turn was
  treated as typed by the operator, so a "yes" from a room mic or a TV approved writes. Voice
  turns are now bound as voice. Single bounded motions and speech still run; anything else needs
  a typed "yes".
- **Prompt lines say who their words came from**
  ([#1943](https://github.com/dennys246/Maxim/issues/1943)). The request, the current-turn lines,
  held inputs, conversation history and the context pool are labelled by origin; voice is tagged
  `[voice, unverified]` and text nobody can attribute `[source unverified]`.
- **With `--interactive false`, Maxim never reads stdin for a prompt, and text a person types
  into a running sim is bound to that person**
  ([#1944](https://github.com/dennys246/Maxim/issues/1944)).
- **A second request to the local LLM server queues instead of cutting a running stream short**
  ([#1609](https://github.com/dennys246/Maxim/issues/1609)). A server started by hand, or one
  left over from an older Maxim, still truncates until it is restarted.
- **One rule decides where a prompt section starts**, for both untrusted-text framing and cloud
  redaction ([#1753](https://github.com/dennys246/Maxim/issues/1753)).
- **An OpenAI or Anthropic provider with no `base_url` always dials the SDK's default
  endpoint**, so a stray `OPENAI_BASE_URL` or `ANTHROPIC_BASE_URL` in the environment no longer
  receives the prompt and the API key ([#1913](https://github.com/dennys246/Maxim/issues/1913)).
  To use another endpoint, set `base_url` on the provider entry in `llm.json`.
- **Context prefetch reads working-directory files only for a line a person typed at this
  machine** ([#1342](https://github.com/dennys246/Maxim/issues/1342), item 2). A voice
  transcript, an `api.run` goal, console chat or a simulated turn no longer pulls local files into
  the model's context.
- **Two more API-key shapes are kept out of `maxim config`, `maxim doctor` and the logs**
  ([#1912](https://github.com/dennys246/Maxim/issues/1912)), edges the
  [GHSA-rm3x-grr2-hfff](https://github.com/dennys246/Maxim/security/advisories/GHSA-rm3x-grr2-hfff)
  fix left.

### A prompt nobody can answer

With interactive mode off, a critical prompt (a plan approval or a safety decision) that gets
no answer is **refused** outside a clean simulation, instead of approved by machine
([#1944](https://github.com/dennys246/Maxim/issues/1944)). The plan-approval prompt, a PLANNING
proposal and a SUPERVISED confirmation all follow that rule. Where a default is used because no
one answered, the tool now says so. In a clean simulation, and with interactive mode on, nothing
changes. `--interactive false` scripted scenarios, the Minecraft harness and headless PLANNING
runs now refuse plans they used to approve.

### Run evidence

- **Sim reports carry a run-evidence stamp** (`report.provenance["run_evidence"]`), **sealed at
  the end of the run, with request counts that close**
  ([#1944](https://github.com/dennys246/Maxim/issues/1944)).
- **A sim report says whether it establishes the model the agent under test ran on** (baseline
  floors B0b).
- `generate_scenario` builds its model through the router and its call accounting, not a private
  agent.

See [`report.json`](/guides/simulation/outputs/#reportjson) for the fields.

### Devices (experimental)

The device registry ([#1806](https://github.com/dennys246/Maxim/issues/1806)) is
**experimental**: `maxim.devices`, and
`maxim device list | show | check | add | repin | rename | forget` and `maxim connect <name>`.
`robots.yaml` has a locked writer that refuses a broken or newer file. A pinned robot remembers
the address its identity was last verified at and tries it when its configured host does not
answer. The `reachy` extra installs `reachy-mini>=1.8.3,<1.9`, the line the daemon is tested
against.

### The loop and its teardown

- A bio stack's end stops the workers it started; a restarted DefaultNetwork hears the bus again;
  MemoryAgent's query threads no longer outlive a run
  ([#1263](https://github.com/dennys246/Maxim/issues/1263)).
- A simulation's end waits for its agent before it releases anything, and a persistent agent's
  tools are restored after an adventure ([#1866](https://github.com/dennys246/Maxim/issues/1866),
  [#1867](https://github.com/dennys246/Maxim/issues/1867)).
- A simulation whose setup fails releases what it started, and `/new` and `/display` typed alone
  reach their commands ([#1839](https://github.com/dennys246/Maxim/issues/1839)).
- An observation no longer waits in a slot a later tick can overwrite
  ([#1928](https://github.com/dennys246/Maxim/issues/1928)).
- The Minecraft harness and the robot get the enrichment pipeline and thought gate their bio
  stack builds, and every loop entry point states what it leaves out
  ([#1858](https://github.com/dennys246/Maxim/issues/1858)).

### Peers and the leader

- **Startup prepares only the large lane**, the only one a model call uses
  ([#1781](https://github.com/dennys246/Maxim/issues/1781)).
- A streamed completion through the leader proxy reaches the peer as it is generated
  ([#1898](https://github.com/dennys246/Maxim/issues/1898)).
- A leader starts its own cloudflared tunnel even when the machine runs cloudflared for other
  tunnels ([#1899](https://github.com/dennys246/Maxim/issues/1899)).
- An abandoned OpenAI or Anthropic call ends its blocked read within a quarter second
  ([#1902](https://github.com/dennys246/Maxim/issues/1902)).
- A model hot swap clears the proxy's cached model list before it answers.
- A router build that falls back to the deprecated `peer.yml` now says that it exports the leader
  key to child processes, with the fix.

### The Console

- **The wheel bundles the maxim-pulse Console v0.4.4** (commit `9af8a57`; contract 0.6.0),
  unchanged from 1.3.5.

### New warnings

**1.3.6 adds no Python `warnings` warning**, so a downstream that runs with warnings as errors
sees none new.

1.3.5 added one its notes did not name: `CostTracker.record(timestamp=...)`,
`CostTracker.get_totals(now=...)` and `CostTracker.get_per_provider_totals(now=...)` raise a
`DeprecationWarning`, and the value is ignored, because cost windows run on the wall clock
([#1769](https://github.com/dennys246/Maxim/issues/1769)). Drop the argument.

The `peer.yml` key-export notice above is a log and display warning, not a `warnings` warning.

### Known open defects

1.3.6 ships these under committed owner exceptions, each with the change that fixes it. All but
#1788 are due by the 1.3.7 cut.

- **Silent-wrong:** a tool's duration never reaches NAc, so no energy cost is booked
  ([#1788](https://github.com/dennys246/Maxim/issues/1788)); the per-mode write limits are not
  enforced by the file tools ([#1811](https://github.com/dennys246/Maxim/issues/1811)).
- **Security:** `maxim.run()` can write and read anywhere under the working directory, its
  prefetch half fixed in 1.3.6 ([#1342](https://github.com/dennys246/Maxim/issues/1342)); a
  leader's llama-cpp-server holds its own local key, not the mesh key
  ([#1632](https://github.com/dennys246/Maxim/issues/1632)); response and whisper config are
  still read from the launch directory
  ([#1825](https://github.com/dennys246/Maxim/issues/1825)).

The engine's
[1.3.6 release notes](https://github.com/dennys246/Maxim/releases/tag/v1.3.6)
and [changelog](https://github.com/dennys246/Maxim/blob/v1.3.6/CHANGELOG.md) have the complete
list.

## Upgrading to 1.3.5

```bash
pip install --upgrade pymaxim
```

1.3.5 makes the agent's gates hold: plan approval, the framing of untrusted text, and an
offline mode the process enforces. Fewer private words reach the logs and the cloud, and every
LLM call is now attributed to the agent and role that made it, or recorded as `unattributed`
when none is bound. It carries no new behavioural claim. Three changes break on purpose and more
break some callers, so read the breaking changes first. If you are coming from 1.3.3 or earlier,
read [upgrading to 1.3.4](#upgrading-to-134) as well.

### Breaking changes

Each of these is marked breaking in the
[changelog](https://github.com/dennys246/Maxim/blob/v1.3.5/CHANGELOG.md), with its migration.

- **`AgentConfig(with_bio_stack=True)` refuses `remembers=False` or `learns=False`**
  ([#1225](https://github.com/dennys246/Maxim/issues/1225)). The bio stack builds a Hippocampus
  and a NAc whatever those flags say, so `create_full_agent` used to undo them in silence. The
  contradiction now raises `maxim.exceptions.AgentConfigContradiction` (a `ValueError`) where the
  config is built. **Migrate:** drop `with_bio_stack` for a lightweight agent without one of
  them, or keep both flags `True`.
- **LLM-calling components need a `role=`, and `run_loop_stack` needs `identity=`**
  ([#1227](https://github.com/dennys246/Maxim/issues/1227)). These are required keywords:
  - `role=` (a `maxim.utils.call_identity.CallRole`) on `maxim.agents.MaximAgent`, `ExecAgent`
    and `LLMWorker`, `simulation.narrator.Narrator`, `simulation.dm_runtime.DMRuntime` and
    `SpawnSubSimulationTool`;
  - `role=` on `FearAgent`, `EntityDesigner` and `ToolPainBridge` when an LLM is given, and
    `fear_role=` on `AgentFactory.create_full_agent` with `fear_llm=`;
  - `identity=` (the agent id to bind) on `maxim.runtime.bootstrap.run_loop_stack`.

  Calling without them raises `TypeError` (`ValueError` for a blank `identity`). **Migrate:** a
  standalone agent uses `from maxim.utils.call_identity import CallRole` and passes
  `role=CallRole.AGENT`; a simulation's agent under test passes `CallRole.AUT`, and its world
  `CallRole.NARRATOR`.
- **`MaximAgent(shared_router=)` and `ExecAgent(shared_router=)` are required keywords**
  ([#1228](https://github.com/dennys246/Maxim/issues/1228)). Every caller states which router
  the agent's ExecAgent runs on, so none builds a second, private one by default. **`None` used
  to mean the lazy build; it now means no LLM.** **Migrate:** pass the router you already hold,
  `None` for an agent with no LLM, or `maxim.agents.exec_agent.BUILD_OWN` to keep the old lazy
  build from `load_llm_config()`. An agent started with `None` logs one WARNING naming
  `BUILD_OWN`. An `agent_profiles.exec_agent` override applies only to that lazy build: a
  handed-in router bypasses it, and a WARNING says so once when they differ. `maxim.run()`'s
  agent and the Console's talk agent now use their own run's router.

**Also breaking for some callers**, each with its migration in the changelog:

- `maxim.agents.WorkingMemorySet.add` requires `provenance=`, a
  `maxim.utils.prompt_text.Provenance` (operator, external or internal)
  ([#1519](https://github.com/dennys246/Maxim/issues/1519)).
- Maxim no longer reads `./robots.yaml`, `./llm.json` or `./data/util/llm.json` from the launch
  directory. Move them to `~/.maxim/robots.yaml` and `~/.maxim/config/llm.json`. Maxim logs a
  warning naming an `llm.json` it ignores
  ([#1806](https://github.com/dennys246/Maxim/issues/1806) PR 0).
- `PolicyType.ASK_ORCHESTRATOR` and `ask_orchestrator()` are removed, and
  `run_agentic_loop(response_policy=)` without `percept_source` is a `TypeError`
  ([#1736](https://github.com/dennys246/Maxim/issues/1736)). `SimulationAdapter(response_policy=)`
  is required ([#1185](https://github.com/dennys246/Maxim/issues/1185)).
- `maxim.simulation.interactive` (`run_interactive_sim`) and
  `simulation_generator.warm_generator` are deleted
  ([#1840](https://github.com/dennys246/Maxim/issues/1840)).
- `hardware.load_robots_config` and `RobotsConfig.from_yaml` raise `RobotsConfigError` on a
  broken file, where they returned an empty config
  ([#1806](https://github.com/dennys246/Maxim/issues/1806) PR 0).
- `BenchmarkRunner.write_paper` returns `(path, cause)`
  ([#1680](https://github.com/dennys246/Maxim/issues/1680)).
- Setting only `MAXIM_ROBOT_NAME` no longer enters the robot runtime, and `--rob`/`--robo` are
  ambiguous abbreviations ([#1806](https://github.com/dennys246/Maxim/issues/1806) PR 0).
- Once robots.yaml pins any robot, a run that would land on an unpinned one (`--robot`,
  `$MAXIM_ROBOT_NAME`, or no name) is refused with exit 2; add `--unpinned` to run it anyway. A
  failed connect of a robot chosen by `--device`/`$MAXIM_DEVICE`, or of any robot once
  robots.yaml pins one (even with `--unpinned`), ends the run instead of running headless
  ([#1806](https://github.com/dennys246/Maxim/issues/1806) PR 1c).
- A failed mid-stream read through `maxim.utils.http.stream_post` raises Maxim's typed
  `HTTPError` subclasses instead of a raw `httpx.HTTPError`
  ([#1902](https://github.com/dennys246/Maxim/issues/1902)).
- `safe_agent_name` moved from `maxim.runtime.tool_dispatch` to `maxim.runtime.loop_state`, and
  `bounded_words` and `RECALLED_WORDS_MAX_CHARS` from `maxim.memory.text` to
  `maxim.utils.prompt_text` ([#1352](https://github.com/dennys246/Maxim/issues/1352)).
- An existing version 1 semantic embedding file is refused and the cache starts empty: memories
  captured before then drop out of semantic search, because nothing re-embeds them
  ([#1685](https://github.com/dennys246/Maxim/issues/1685)). Running 1.3.4 or older on the same
  state directory afterwards empties the cache again. Semantic similarity is off by default.
- An llm.json routing config that cannot be applied as written (`tiers` or `functions`)
  refuses the run at start (exit 2). Check yours with `maxim doctor`
  ([#1601](https://github.com/dennys246/Maxim/issues/1601)).
- **An explicit llm.json provider entry no longer inherits the active profile's `base_url`,
  `api_key_env` or `api_key`.** One that relied on that needs its own `api_key_env` or
  `api_key`; without one it is refused with a missing-key warning
  ([GHSA-rjg9-f5r9-7x7p](https://github.com/dennys246/Maxim/security/advisories/GHSA-rjg9-f5r9-7x7p)).
- **`maxim serve` no longer prints the console token when its output is redirected**; use
  `maxim serve --show-token` ([details](/reference/cli/#console-server)).

### Security

**Four security advisories are fixed in 1.3.5.** They affect pymaxim 1.3.4 and earlier.
Upgrade, then read each advisory for what to do:

- [GHSA-vqv5-8452-qvm5](https://github.com/dennys246/Maxim/security/advisories/GHSA-vqv5-8452-qvm5): under `strict` (the default) and `standard` redaction, the current percept's heard
  speech and typed input, and some learned-experience tool results, still reached a cloud
  provider.
- [GHSA-6q46-55c7-j3qr](https://github.com/dennys246/Maxim/security/advisories/GHSA-6q46-55c7-j3qr): the leader proxy's handling of the request target and body framing let a client
  steer the upstream request.
- [GHSA-rjg9-f5r9-7x7p](https://github.com/dennys246/Maxim/security/advisories/GHSA-rjg9-f5r9-7x7p): a provider whose configured `base_url` was blocked fell back to `OPENAI_BASE_URL`
  or api.openai.com with its own key, `--cloud-fallback` sent other cloud providers' keys to
  api.openai.com, and an explicit provider entry could inherit another provider's endpoint or key.
- [GHSA-rm3x-grr2-hfff](https://github.com/dennys246/Maxim/security/advisories/GHSA-rm3x-grr2-hfff): a lane's remote API key (the leader key, in a peer setup) could be written to logs,
  a doctor row and `maxim config` output, and the console token to a log through the `maxim serve`
  startup banner.

**Rotate what may have leaked:**

- **The key your remote lane uses**, if a host ran 1.3.4 or earlier with a remote lane. For the
  leader key: `maxim tunnel key rotate` on the leader and restart it, then
  `maxim peer key set <new key>` on each peer.
- **The console token** (`maxim serve --rotate-token`), if `maxim serve` ran with its output
  going to a log file or a system journal.
- **On a Reachy Mini**, also clear the robot's journal after upgrading (the
  [GHSA-rm3x](https://github.com/dennys246/Maxim/security/advisories/GHSA-rm3x-grr2-hfff)
  advisory gives the steps).

Read the Security section of the
[changelog](https://github.com/dennys246/Maxim/blob/v1.3.5/CHANGELOG.md) first. In short:

- **A refusal is no longer read as a "yes".** The plan-approval parser approved "stop, don't run
  it" and "not ok". Plan approval, action confirmation and the timeout-retry prompt now share one
  reader: only a whole `yes`, `y` or `approve` approves
  ([#1185](https://github.com/dennys246/Maxim/issues/1185)). A simulation adapter no longer
  answers "yes" on its own ([#1723](https://github.com/dennys246/Maxim/issues/1723)).
- **Stored outside text reaches a prompt only inside an untrusted-content frame**, and a live
  voice request is labelled on its first prompt as heard from an unverified speaker
  ([#1519](https://github.com/dennys246/Maxim/issues/1519)). Invisible format characters in
  tool output are shown as `<U+XXXX>`.
- **The semantic embedding file loads with pickle off**
  ([#1685](https://github.com/dennys246/Maxim/issues/1685)).
- **Private tool output and model replies no longer reach `MAXIM_LOG_FILE`, stdout or the
  leader's `/v1/debug/logs` as text** ([#1751](https://github.com/dennys246/Maxim/issues/1751),
  [#1775](https://github.com/dennys246/Maxim/issues/1775)). A simulation's own records still keep
  them.
- **URLs in logs, errors and network replies have their credentials, private paths and query
  keys removed** ([#1801](https://github.com/dennys246/Maxim/issues/1801)). The Console chat
  keeps links whole.
- **Strict cloud redaction covers every private section of the standalone exec prompt**
  ([#1752](https://github.com/dennys246/Maxim/issues/1752)).
- **Agent file tools can no longer rewrite Maxim's own control-plane files**, and Maxim no
  longer reads an `llm.json` from the directory it was started from
  ([#1806](https://github.com/dennys246/Maxim/issues/1806) PR 0). `edit_file` now needs the same
  approval as `write_file`. The per-mode write limits are still not enforced by the file tools
  ([#1811](https://github.com/dennys246/Maxim/issues/1811), open).
- **No file write can add an invisible character that was not there.** `write_file` saves
  right-to-left marks, zero-width joiners and soft hyphens as visible `<U+XXXX>` text. Real
  right-to-left or joiner text must come from the text an `edit_file` replaces, or be written
  through `bash`.

### Other changes you may notice

- **If FastAPI requests answer 500 after a fresh install:** `opentelemetry-api` 1.46.0 breaks
  FastAPI 0.165's telemetry, and 1.3.5's `console`, `llm-server` and `comms` extras exclude that
  version. An existing install holding it can run `pip install -U opentelemetry-api`.
- Plan and confirmation prompts take only a whole yes-or-no word (`yes`, `y`, `approve`; `no`,
  `n`, `reject`, `cancel`, `stop`). "ok", "sure" and "go ahead" ask again.
- A headless run at the PLANNING autonomy level now executes allow-listed tools and refuses
  anything that needs a person. The default supervision policy's confidence floor is 0.7 (was
  0.8). This loosens the default for `maxim.api` and the Console.
- A sim report's action totals leave out the markers the loop makes for itself, so they are not
  comparable with earlier reports. `actions.jsonl` stays complete.
- If you parse logs: `cloud_audit.jsonl`'s `agent` field is now the agent id, and an unbound
  action's `agent_id` is `"unattributed"` instead of `null`
  ([#1227](https://github.com/dennys246/Maxim/issues/1227)).
- A `config.json` that cannot be parsed refuses startup.
- A `robots.yaml` key Maxim does not know, a duplicate key, or a quoted `primary:` is now an
  error.
- pymaxim allows rich 14 and 15 ([#1768](https://github.com/dennys246/Maxim/issues/1768)).

### The gates

- **A "yes" at the plan prompt runs the plan, exactly once.** Before, an approval never
  executed anything in production. The prompt shows the tool and parameters that will run
  ([#1185](https://github.com/dennys246/Maxim/issues/1185)).
- **A simulation's response policy now answers its gating prompts**, where the adapter's own
  default "yes" used to ([#1185](https://github.com/dennys246/Maxim/issues/1185)).
- **A run nobody can answer retries an LLM timeout twice, then ends the turn.** This covers
  headless runs (`interactive=False`) and the Console. Before, they parked a timeout and never
  retried. The timeout prompt no longer accepts "skip"
  ([#1185](https://github.com/dennys246/Maxim/issues/1185)).
- **A model that keeps naming a refused tool no longer loops**: it re-plans at most twice in a
  row, then the turn ends ([#1549](https://github.com/dennys246/Maxim/issues/1549),
  [#1550](https://github.com/dennys246/Maxim/issues/1550),
  [#1845](https://github.com/dennys246/Maxim/issues/1845)).
- **The loop now tells a goal what happened to its tool call**, so the call is no longer
  proposed again on every pass ([#1414](https://github.com/dennys246/Maxim/issues/1414)).

### Offline

- **`llm.offline`: an offline mode enforced in the process** (config format 1.5). Set it with
  `maxim config set llm.offline true`. The router runs in-process lanes only, and a cloud, peer
  or loopback-server lane refuses by name with `OfflineRefusal`. Each path that would fetch or
  spawn (docker, web search, weight and voice downloads, SMS) refuses first
  ([#1315](https://github.com/dennys246/Maxim/issues/1315) items 10a and 10b).
- **A profile you chose is never swapped offline**: a missing one is refused by name. An
  offline run's `report.json` says what it could not do.
- **`llm.offline` works on macOS and Linux only.** On Windows it refuses to start. Native-code
  network clients are refused at their call sites, not by the latch.

### Routing and identity

- **llm.json `tiers` now apply**, and a routing config that cannot be applied as written refuses
  the run at start (exit 2) ([#1601](https://github.com/dennys246/Maxim/issues/1601)).
- **A two-model run (`--aut-model`) runs the agent under test on the AUT's own model**, and
  refuses when that router cannot be built. The sim report's cost now counts both models
  ([#1228](https://github.com/dennys246/Maxim/issues/1228)).
- **Every LLM call is attributed to the agent and role that made it**, or recorded as
  `unattributed` when none is bound ([#1227](https://github.com/dennys246/Maxim/issues/1227)).
- **`maxim peer connect --cloud` no longer fails as an unknown option.** It records that the URL
  is public-facing; nothing routes on it
  ([#1780](https://github.com/dennys246/Maxim/issues/1780)).

### Robots

- **`robots.yaml` is strict and typed.** A broken file stops a robot run instead of running
  headless, and a networked entry can no longer ask for this machine's camera
  ([#1806](https://github.com/dennys246/Maxim/issues/1806)).
- **A `hardware_id:` pin is verified on connect**: an entry that pins one connects only to that
  robot. Nothing writes `hardware_id:` yet.
- **Choose a robot by name, experimental.** `maxim --device <name>`, or `$MAXIM_DEVICE`,
  connects exactly one robots.yaml entry or refuses before dialling anything; an unpinned entry
  needs `--unpinned` with it (and since nothing writes `hardware_id:` yet, that is every entry
  today).
- **Stopping mid-reply no longer gets the app killed.** A call to the leader or a peer drops its
  connection within about a quarter of a second when the app is stopped, instead of the app
  being killed at the robot app host's 20-second grace
  ([#1902](https://github.com/dennys246/Maxim/issues/1902)).

### Memory

- **Sleep no longer deletes a record of what a person said without compressing it first**
  ([#1710](https://github.com/dennys246/Maxim/issues/1710)).
- **Embedding saves are atomic** ([#1531](https://github.com/dennys246/Maxim/issues/1531)), and
  saved id indexes no longer follow `PYTHONHASHSEED`
  ([#1789](https://github.com/dennys246/Maxim/issues/1789)).
- **`maxim.run(learning=True)` recalls memories into its prompt**
  ([#1844](https://github.com/dennys246/Maxim/issues/1844)).

### The Console

- **The wheel bundles the maxim-pulse Console v0.4.4** (commit `9af8a57`; contract 0.6.0),
  unchanged from 1.3.4.

### Known open defects

1.3.5 ships these under committed owner exceptions, each with the change that fixes it. All but
#1788 are due by the 1.3.6 cut.

- **Silent-wrong:** a tool's duration never reaches NAc, so no energy cost is booked
  ([#1788](https://github.com/dennys246/Maxim/issues/1788)); an adopted agent's tool lease is
  left unrestored when a run stops, or restored under a live loop
  ([#1866](https://github.com/dennys246/Maxim/issues/1866)); the per-mode write limits are not
  enforced by the file tools ([#1811](https://github.com/dennys246/Maxim/issues/1811)); a sim's
  imagined links reach disk at full strength on the persistent-agent path
  ([#1867](https://github.com/dennys246/Maxim/issues/1867)).
- **Security:** `maxim.run()` can write anywhere under the working directory, and prefetch
  reads it outside the tool registry ([#1342](https://github.com/dennys246/Maxim/issues/1342));
  a local llama-cpp-server lets any keyed request cut short another client's stream
  ([#1609](https://github.com/dennys246/Maxim/issues/1609)); a leader's llama-cpp-server holds
  its own local key, not the mesh key ([#1632](https://github.com/dennys246/Maxim/issues/1632));
  a room-mic wake-word turn can run effects without typed confirmation
  ([#1729](https://github.com/dennys246/Maxim/issues/1729)); framing and cloud redaction use two
  different rules for where a prompt section starts
  ([#1753](https://github.com/dennys246/Maxim/issues/1753)); the device registry, from PR 1d on
  ([#1806](https://github.com/dennys246/Maxim/issues/1806)); response and whisper config are
  still read from the launch directory
  ([#1825](https://github.com/dennys246/Maxim/issues/1825)).

The engine's
[1.3.5 release notes](https://github.com/dennys246/Maxim/releases/tag/v1.3.5)
and [changelog](https://github.com/dennys246/Maxim/blob/v1.3.5/CHANGELOG.md) have the complete
list.

## Upgrading to 1.3.4

```bash
pip install --upgrade pymaxim
```

1.3.4 ships the defects maxim-pulse found on a real Reachy Mini running 1.3.3, Talk's recall
across sessions, and a stop that saves before it is killed. Some changes break on purpose, so
read the breaking changes first. If you are coming from 1.3.2 or earlier, read
[upgrading to 1.3.3](#upgrading-to-133) as well.

### Breaking changes

Each of these is marked breaking in the
[changelog](https://github.com/dennys246/Maxim/blob/v1.3.4/CHANGELOG.md), with its migration.

- **Every executor now takes a required `ToolPolicy`; `permissions=` is removed**
  ([#1315](https://github.com/dennys246/Maxim/issues/1315), the atonia gate).
  `Executor(registry, *, policy=...)`, `build_executor(..., policy=...)` and
  `AgentConfig(..., policy=...)` require a `maxim.runtime.tool_policy.ToolPolicy`. Passing
  `None` or omitting it raises `TypeError`, and so do the old `permissions=` keyword, the
  `AgentConfig.permissions` field and a positional argument after `Executor`'s registry.
  Migrate:
  - `build_executor(reg, pain_bus=..., permissions=None)` →
    `build_executor(reg, pain_bus=..., policy=ToolPolicy.unrestricted(reason="..."))`;
  - an `AgentPermissions` allow or deny list → `ToolPolicy.only(names, ceiling=Effect.ALL, reason=...)`
    or `ToolPolicy.deny(names, reason=...)`;
  - `AgentConfig(...)` for an agent with no executor (`create_agent`) → `policy=None`;
  - `agents.permissions.tool_permissions_from_settings` →
    `runtime.tool_policy.policy_from_tools_settings`.

  None of these is in the stable API. The stable verbs (`maxim.run`, `create.*`, `load.*`)
  build their own policy, so their signatures are unchanged.
- **`maxim.run()`'s path-taking file tools reach only the run's workspace,
  `<home>/.maxim_workspace`** ([#1342](https://github.com/dennys246/Maxim/issues/1342), first
  half). `home_dir` defaults to `~/.maxim`. Before, `read_file`, `write_file`, `edit_file`,
  `glob`, `search_code` and the git tools reached the process working directory. They no longer
  reach it, nor the home's own stores, config or other agents' homes. `bash` and `execute_file`
  now start in the workspace, but a shell command, or the file's code, can still reach any
  absolute path; `maxim.run`'s passive mode refuses both. **Migrate:** put the files a run
  should see in `<home_dir>/.maxim_workspace` (created on first run), or pass `home_dir=` to
  choose the home.
- **`maxim.utils.http.TimeoutPolicy.total_s` is renamed `pool_s`**
  ([#1715](https://github.com/dennys246/Maxim/issues/1715)). It only ever bounded the wait for
  a pooled connection, though nearly every caller set it as if it bounded the whole request. No
  behaviour changes. **Migrate:** code that constructs `TimeoutPolicy(total_s=...)` gets a
  `TypeError` and should pass `pool_s=` instead.
- **`create.pool` needs an LLM router, and `create.router` raises instead of returning `None`**
  ([#1338](https://github.com/dennys246/Maxim/issues/1338)). Both are stable surfaces.
  `create.pool(..., llm_router=...)` raises `ConfigurationError` without the new keyword.
  **Migrate:** pass `llm_router=maxim.create.router(<profile>)`. `create.router(model)` raises
  `ConfigurationError` naming what is missing (a cloud profile's key, or a configured local
  profile) when no backend could be built. **Migrate:** a caller that checked for `None`
  catches `ConfigurationError`.
- **Custom speakers** ([#1435](https://github.com/dennys246/Maxim/issues/1435)).
  `ResponseOutput`'s `speaker_fn` is now called as `speaker_fn(samples, sample_rate=<tts rate>)`
  and must return whether it played; a single-argument `speaker_fn` now fails and reports
  `spoken: False`. `push_audio_to_device` requires `sample_rate`. **Embedders must call
  `start_device_player(mini)` before speaking.**

**Hippocampus files move to `_format_version` 1.2.** 1.1 stores a tool result as data, not its
Python repr; 1.2 keeps your words through compression. Older files load.

### Security

**Upgrade to 1.3.4** if you route to a cloud model under the `strict` or `standard` cloud
redaction policy. Two advisories, both rated medium, affect pymaxim 1.3.3 and earlier and are
patched in 1.3.4:

- [GHSA-8r36-g3rm-mf85](https://github.com/dennys246/Maxim/security/advisories/GHSA-8r36-g3rm-mf85): strict cloud redaction ended a private section at any header-shaped content line,
  shipping the rest of that section to the cloud.
- [GHSA-7xgg-5cm6-g46f](https://github.com/dennys246/Maxim/security/advisories/GHSA-7xgg-5cm6-g46f): strict redaction did not cover follow-up tool results, so they
  shipped to the cloud. The advisory's second path, held inbound messages, exists only since
  [#1481](https://github.com/dennys246/Maxim/issues/1481), which is new in 1.3.4, and 1.3.4
  covers it.

Local-only routing and the `relaxed` policy are not affected. 1.3.4 renders private prompt sections by
identity instead of by their text. Read the Security section of the
[changelog](https://github.com/dennys246/Maxim/blob/v1.3.4/CHANGELOG.md) for the rest. In short:

- **Sim records no longer keep a URL's credentials, path or query, and HTTP logs no longer keep
  its username and password** ([#1404](https://github.com/dennys246/Maxim/issues/1404)).
- **A page the model fetches can no longer hold the call open by sending slowly**: `fetch_url`
  takes a whole-request deadline ([#1715](https://github.com/dennys246/Maxim/issues/1715)).
- **Cloud redaction renders private prompt sections by identity.**

### The robot

- **It speaks, at the right speed.** The Reachy speaker sink no longer reports a silent drop
  as played, resamples to the device's rate, and refuses loudly when the player is not started
  ([#1435](https://github.com/dennys246/Maxim/issues/1435)). `maxim --tts` speaks, or refuses
  at start ([#1437](https://github.com/dennys246/Maxim/issues/1437)).
- **It hears again.** Voice input had been off since April behind one warning
  ([#1436](https://github.com/dennys246/Maxim/issues/1436)).
- **Motion safety.** No non-finite, out-of-range-duration or instant command reaches a motor
  ([#1496](https://github.com/dennys246/Maxim/issues/1496)), and no too-fast,
  wrongly-referenced or mid-path-unsafe one either: a turn that would sweep the neck through
  about 180° mid-move is split or refused
  ([#1499](https://github.com/dennys246/Maxim/issues/1499)). A move's outcome reaches the
  model, not just "queued".
- **Inbound comms reach the robot.** Every comms endpoint had answered 422, so no inbound SMS
  reached it ([#1466](https://github.com/dennys246/Maxim/issues/1466)), and a message now
  reaches the model framed as untrusted data
  ([#1481](https://github.com/dennys246/Maxim/issues/1481)).
- **The controller cleans up after itself.** It gives the daemon's camera and audio back after
  a `no_media` connection and closes its SDK client on disconnect
  ([#1704](https://github.com/dennys246/Maxim/issues/1704),
  [#1712](https://github.com/dennys246/Maxim/issues/1712)), and a fresh pose read gets its full
  deadline ([#1706](https://github.com/dennys246/Maxim/issues/1706)).
- **Known oddity, under investigation.** On the project's test unit the head stops near 56° of
  yaw, short of the ±65° clamp, and in later joint checks only about 50° on the negative side
  ([#1707](https://github.com/dennys246/Maxim/issues/1707)). The motion code behind it is sound
  by its tests: its clamp matches Pollen's documented ±65° limit, the SDK's default (analytical)
  kinematics solve to 65°, and the clamp and path tests pass. Whether the shortfall is this
  unit's mechanism (two of its six head motors were replaced, and the errors behave like
  friction or weak holding torque) or the head's real range with the body held (Pollen's Placo
  model caps head-to-body yaw at 55°) is an open question with Pollen. The full embodied run on
  the robot is still owed ([#1708](https://github.com/dennys246/Maxim/issues/1708)).

### Recall

- **What you tell Talk is now stored, and a later question that shares a word with it can
  recall it**, across a restart and past compression
  ([#1444](https://github.com/dennys246/Maxim/issues/1444),
  [#1163](https://github.com/dennys246/Maxim/issues/1163),
  [#1064](https://github.com/dennys246/Maxim/issues/1064),
  [#1447](https://github.com/dennys246/Maxim/issues/1447),
  [#1137](https://github.com/dennys246/Maxim/issues/1137)). Recalled words are framed as
  untrusted content, because text replayed into later prompts is a stored-injection channel.
- **What this does not claim.** Recall matches words (stemmed keys), not meaning. A question
  that shares no word with what was said, or only a spelling variant, recalls nothing
  ([#1516](https://github.com/dennys246/Maxim/issues/1516)). The behavioural evidence is narrow:
  see [cross-session memory persistence](/research/evidence/#cross-session-memory-persistence).

### Stopping

- **A stop saves memory first and finishes within the caller's deadline**, so a Reachy stop no
  longer loses the session-end save to the daemon's ~20 s kill
  ([#1438](https://github.com/dennys246/Maxim/issues/1438)).
- **SIGTERM saves too**, and a forced stop kills every LLM server and tunnel maxim started and
  nothing it did not ([#1344](https://github.com/dennys246/Maxim/issues/1344)).
  `maxim llm reap` cleans up a leftover server, at a terminal only.

### The atonia gate: first pieces, Experimental

- `maxim.advisor`, an observer that judges a batch of events and proposes but cannot act;
  every tool declares what it can cause; and every executor takes a required `ToolPolicy`
  ([above](#breaking-changes-2); [#1315](https://github.com/dennys246/Maxim/issues/1315)).
- **The gate is not complete.** The offline latch (`MAXIM_OFFLINE`) ships but is not yet safe
  for operators (`MAXIM_OFFLINE=1 maxim doctor` crashes), and this release has no
  `llm.offline` mode.

### The Console

- **The wheel bundles the maxim-pulse Console v0.4.4** (commit `9af8a57`; 1.3.3 bundled
  v0.4.2). The Console's API contract is unchanged at 0.6.0.
- **Correction to the 1.3.3 notes:** they said typed payloads would come in 1.3.4. They did
  not. Typed payloads ([#1336](https://github.com/dennys246/Maxim/issues/1336), contract 0.7.0)
  wait for a maxim-pulse release built for 0.7.0.

The engine's
[1.3.4 release notes](https://github.com/dennys246/Maxim/releases/tag/v1.3.4)
and [changelog](https://github.com/dennys246/Maxim/blob/v1.3.4/CHANGELOG.md) have the complete
list.

## Upgrading to 1.3.3

1.3.3 adds no new research claim about how agents behave, but it does change how the software
behaves, and some changes break existing setups on purpose. Do the security steps first.

### Security: every local model server has a key

Every `llama-cpp-server` that Maxim starts now requires a key, a solo machine's included
([#1314](https://github.com/dennys246/Maxim/issues/1314)). Through 1.3.2 only a leader's server
had one, so any other process or user on a shared machine could use a solo's model. A leader's
server still uses the mesh key. Every other server uses a key file,
`~/.config/maxim/llm_server_key` (owner-only, 0600; `%APPDATA%\maxim\llm_server_key` on
Windows), which Maxim creates the first time it starts one.

1. **Upgrade every maxim on the machine together.** Run `pip install --upgrade pymaxim` in every
   virtualenv, notebook kernel and service that runs Maxim, then restart each one. An older
   maxim reuses the new keyed server and gets a 401 on every call.
2. **Stop any model server an older maxim started.** It runs as `llama_cpp.server`, on port 8100
   by default; on macOS or Linux, `pkill -f llama_cpp.server` stops it. 1.3.3 refuses a server
   that answers without a key, so if you skip this step the next start fails and tells you; once
   the old server is gone, the next start spawns a keyed one. Nothing is stopped for you.
3. **Only if you set a lane URL yourself.** A lane is one of Maxim's model connections, by
   tier (`LARGE`, `MEDIUM`, `SMALL`; see [networking](/guides/networking/)). If you pointed one
   at a server on this machine with `MAXIM_LANE_<TIER>_REMOTE_URL`, Maxim attaches no key to it:
   set `MAXIM_LANE_<TIER>_REMOTE_API_KEY`. `maxim doctor` (its "Loopback lane auth" check)
   prints the command, naming the key file but never the key. If you never set a lane URL, skip
   this.
4. **In a container with a read-only home**, make `~/.config/maxim` writable, or Maxim cannot
   create the key file and refuses to start the server.

To replace the key, delete `llm_server_key`; the next start creates a new one.

The other security changes:

- **The agent can no longer change the operator's internet switch**
  ([#1345](https://github.com/dennys246/Maxim/issues/1345)). Its `internet_access_toggle` can
  only turn internet off, only for its own session, and never writes the setting to disk. Only
  the operator turns internet on, with `maxim.utils.set_internet_access(True)`. If an agent on
  1.3.2 or earlier turned internet off in your saved setting, the startup warning names it.
  Still open ([#1399](https://github.com/dennys246/Maxim/issues/1399)): after the agent turns
  internet off for its session, the prompt still lists the internet tools, and calling them is
  refused.
- **The file tools refuse to write git configuration**
  ([#957](https://github.com/dennys246/Maxim/issues/957)): anything under `.git`, a git
  directory under another name, and your user- and system-level git config
  (`~/.gitconfig` and the like). `.gitignore`, `.gitattributes` and `.github/` stay writable. A
  workflow that had the agent edit `.git/config` or `~/.gitconfig` breaks. This narrows a way
  to make git run code; it does not close it, because `bash` can still write there.
- **Sim reports no longer record an endpoint's credentials, path or query**
  ([#997](https://github.com/dennys246/Maxim/issues/997)). In `report.json`,
  `language_endpoint` and `aut_endpoint` keep `scheme://host[:port]` only, such as
  `http://127.0.0.1:8100` rather than `http://127.0.0.1:8100/v1`. If a script read `/v1` or
  another path part from those fields, take it from your own configuration instead.
- **An unusable leader key is a clear refusal**, never a traceback or a silent "no key"
  ([#1311](https://github.com/dennys246/Maxim/issues/1311)). `maxim oasis serve --insecure`
  with a key file that exists but cannot be used now exits 2; it used to serve without auth.

### Behaviour changes and what to do

- **`maxim --clear-memory` now reaches every agent in your data home**
  ([#1337](https://github.com/dennys246/Maxim/issues/1337)). It used to clear `./data` in the
  directory you ran it from. Now it works in `~/.maxim` (or `$MAXIM_DATA_HOME`), and an agent
  store you name (`hippo`, `nac` and the like; all types with no `TYPE`) is cleared in every
  agent's home there. **Check any script that passes
  `--clear-memory` before you upgrade.** It lists every path it will delete before asking. Off a
  terminal it refuses with exit 2 unless you pass `--yes`, and with `--yes` it deletes across
  all agents. Declining exits 1 (it used to exit 0). A `./data` that holds memory is named in a
  warning and left alone; pass `--home-dir` to clear it too. `sim_reports/` is never cleared.
- **An agent's saved reward and fear learning (the [NAc](/systems/nucleus-accumbens/)) no
  longer fades while it is switched off.** A saved agent resumes with its learning intact,
  however long it was off. So a learned fear, including one imported in a bundle, never fades:
  nothing in Maxim unlearns a fear yet. To restore the old offline decay from Python, build the
  NAc with `NACConfig(offline_wall_decay=True)`; there is no CLI or config switch for it.
  `NAc.load(apply_decay=...)` is deprecated and is removed in 1.5.0. `--resume-sim` still
  passes it internally, so the `DeprecationWarning` it raises there is expected; ignore it. A loaded `nac.json` now has its values clamped to range, with a warning
  ([#1102](https://github.com/dennys246/Maxim/issues/1102)).
- **A missing local model downloads only with consent, on every path**
  ([#1343](https://github.com/dennys246/Maxim/issues/1343)). A first `maxim.run()` in a
  notebook no longer downloads a model silently. Grant it once with
  `maxim config set llm.auto_download true`, or call `maxim.download_model(name)`.
  `llm.auto_download` in `config.json` is now a grant on every path, and an explicit
  `MAXIM_AUTO_DOWNLOAD_MODELS=0` overrides a config `true`.
- **A benchmark passes only strictly** ([#1310](https://github.com/dennys246/Maxim/issues/1310)).
  A model passes only when at least one scoring threshold was applied, every applied threshold
  held, every expectation was met and no run errored; otherwise `maxim --sim benchmark` exits 1.
  The shipped `cognitive_suite` cannot pass yet, for any model, and its runs now report FAIL
  instead of passing on empty inputs. See [benchmarks](/guides/benchmarks/#scoring-and-thresholds).
- **A refused tool call goes back to the model**
  ([#1413](https://github.com/dennys246/Maxim/issues/1413)). An LLM-driven run can make up to
  two extra model calls each time the model picks a tool it is not allowed, so action counts,
  cost and blocked counts are not comparable to 1.3.2. The model is also no longer offered
  `execute_file`, which was always refused; account for it when you compare prompts across
  versions.
- **One message in Console Talk is one observation**
  ([#1414](https://github.com/dennys246/Maxim/issues/1414)). It used to become a new memory
  every half second, so memory counts from Console sessions are not comparable to 1.3.2.
- **An agent id containing `:` is refused when the agent is named**, with
  `InvalidAgentIdError`, by `maxim.create.agent`, `maxim.load.agent` and the agent builders.
  On 1.3.2 such an agent's learning was filed under the wrong agent when it reloaded. To keep
  one, rename its directory under `~/.maxim/agents/` to a name without `:` and load it by the
  new name.
- **Python API.** `InternetAccessTool` no longer takes `set_internet_access_fn=`, and
  `maxim.utils.set_internet_access` defaults to `source="operator"`. NAc's credit methods raise
  `ValueError` on a NaN or infinite input.

### The Console

- **`pymaxim[console]` now installs `websockets`**, so `/ws` (the activity and thinking panels,
  live health, turn status) works from a clean install. In 1.3.2 `/ws` answered 404
  ([#1347](https://github.com/dennys246/Maxim/issues/1347)).
- **Piper speaks again** ([#1332](https://github.com/dennys246/Maxim/issues/1332)). In 1.3.2
  every synthesis failed on every installable piper version, so spoken-code pairing played
  nothing. **A correction:** the 1.3.2 notes said "verified Piper voice provisioning". That
  overclaimed: 1.3.2 verified the voice's files and that the voice loaded, not that it could
  speak, and it could not.
- **Talk, the Console's chat view, is offered only the tools it may use**
  ([#1412](https://github.com/dennys246/Maxim/issues/1412)), and a refused tool call goes back
  to the model instead of leaving the turn to time out
  ([#1413](https://github.com/dennys246/Maxim/issues/1413)).
- **Pairing arms only on a voice that has spoken**
  ([#1334](https://github.com/dennys246/Maxim/issues/1334)). A robot whose voice loads but
  cannot speak stays on the paste sign-in.
- **The wheel bundles the maxim-pulse Console v0.4.2** (commit `bcd0d1e`; 1.3.2 bundled v0.4.0).
  The Console's API contract is unchanged at 0.6.0. Typed payloads (contract 0.7.0) were
  planned for 1.3.4; they did not come in 1.3.4 and wait for a maxim-pulse release built for
  0.7.0.
- **A setup change made in the Console reaches the next talk without a restart**
  ([#1411](https://github.com/dennys246/Maxim/issues/1411)). A `maxim config set` from another
  process still needs one. `maxim serve` also no longer hangs up to 15 s on shutdown after a
  Console tab closes.

The engine's
[1.3.3 release notes](https://github.com/dennys246/Maxim/releases/tag/v1.3.3)
and [changelog](https://github.com/dennys246/Maxim/blob/v1.3.3/CHANGELOG.md) have the complete
list, with the guard behind each fix.

### Release integrity

1.3.3 is the first pymaxim release that CI publishes. A signed tag starts the release, which
requires a green nightly run on that exact commit, smoke-tests the exact wheel in a clean
environment, waits for the owner's approval, and publishes through PyPI trusted publishing,
with no stored token. The bundled
Console must be the pinned, newest maxim-pulse release, and the build refuses any other. Two
optional extras, `tts` and `console`, are tested nightly against their real libraries, at the
lowest versions they declare and at the latest, and a release waits for those runs. The other
extras are not tested this way yet.

## Upgrading to 1.3.2

```sh
pip install --upgrade pymaxim
```

### Leaders first: the security fix

If any machine you run is a **leader** (it hosts a model for peers), do this before anything
else, **on that machine**, and then stop and start Maxim there. That includes a machine that
became a leader by default, which the Python API (`maxim.run`, `maxim.create.router`) also did
on any host with a GPU, Apple Silicon included ([advisory](https://github.com/dennys246/Maxim/security/advisories/GHSA-7qh4-mp34-88v9)):

0. On the leader itself, `pip install --upgrade pymaxim`.
1. Run `maxim doctor` on it. It now fails a leader that could not start, and shows whether
   remote admin is on.
2. If it was a leader only because no role was set, make that explicit:
   `maxim config set role leader`. The default role is now `solo`.
3. If it has no mesh key, create one with `maxim tunnel key rotate`, then give it to each peer
   with `maxim peer key set <key>`. If the key file is readable by others, fix it with
   `chmod 600 ~/.config/maxim/api_key`. A leader without a usable key exits with code 2 and names
   the path and the fix.
4. If you use `maxim peer update`, `install`, `restart` or `llm`, opt in on the leader:
   `maxim config set proxy.allow_remote_update true`. The old `MAXIM_ALLOW_REMOTE_UPDATE`
   variable is ignored now, because older leaders set it themselves.
5. Peers that called the leader at `http://<leader>:8100` directly must use `:8099`. The model
   server now listens on `127.0.0.1` only.

A machine that now stays `solo` by default, with a cloud API key in its environment and no
`llm.profile` set, may auto-select a cloud model.

**Do not upgrade a leader with `maxim peer update && maxim peer restart`.** A remote restart
reuses the old process's environment, and a leader that now refuses to start leaves you no
remote way back.

1.3.2 turns several silent losses into errors. If you use the Python memory API, load past
runs, keep an internet policy file, or give the agent host tools, check these first.

**Memory stores**

- **A store will not save over a file it never read.** `Hippocampus.save()`, `ATL.save()`,
  and the NAc, EC, SCN, AngularGyrus and cross-layer graph saves raise
  `StoreOverwriteRefused` (a `FileExistsError`, exported from `maxim`) when the file exists
  and this instance neither read nor created it. To keep the memories, open the store with
  `maxim.load.hippocampus(path)` (or `load.atl`, `load.nac`) and save it back with that path:
  `hippo.save(path)`. A store from `load.*` has no path of its own: a bare `save()` raises
  `ValueError` for Hippocampus and NAc, and silently does nothing for ATL, so always pass the
  path. To replace the file on purpose, pass `save(overwrite=True)` or call
  `allow_overwrite()` first.
- **`maxim.create.hippocampus` and `create.atl` refuse an existing store** when they are
  built, not at the first save. Use `maxim.load.*` to keep it, or `overwrite=True` to replace
  it. `maxim.create.agent(name)` raises `FileExistsError` if that agent already has state; use
  `maxim.load.agent(name)`.
- **Loading is stricter.** `Hippocampus.load()` and `ATL.load()` raise `FileNotFoundError` on a
  missing file (`load(missing_ok=True)` keeps the old behaviour), and `maxim.load.*` raises
  `MemoryCorruptionError` for an unreadable file. An unreadable file is kept as
  `<name>.corrupt-<UTC time>` before a store starts fresh.
- **`~` is expanded** in every store path, so `"~/..."` now means your home directory. Before,
  it wrote a directory literally named `~` and `load.hippocampus("~/...")` returned an empty
  store.
- **`export_memories()["memory_summaries"]`** items no longer carry `valence` (it was always 0).
  Read `outcome` instead: `success`, `failure` or `unknown`.

**Runs and data**

- **`maxim.load.session(id)`** resolves an exact id or a path first. A prefix that matches more
  than one run raises `maxim.RunDirAmbiguous`; before, it silently loaded the newest. An id
  that also names a directory in your working directory is refused as ambiguous, so pass a
  path to be exact.
- **The Python API follows `MAXIM_DATA_HOME`.** `maxim.run`, `maxim.observe` and `maxim.recall`
  default to the data home, not a literal `~/.maxim`. `maxim.run(learning=True)` keeps its agent
  in `<data home>/agents/api_agent/`; the first run moves the old files there once.
- **`--sim research`** writes under `<data home>/sim_reports/`, not `./data/sim_reports/` in
  the directory you ran it from.

**Configuration**

- **`maxim config set` pins a value** even when it equals the default, and `maxim config unset
  <field>` returns it to the default.
- **`maxim config set` refuses a file written by a newer Maxim.** `maxim config downgrade` keeps
  the settings this build knows and sets the rest aside in `config.preserved.json`; after
  upgrading again, `maxim config restore-preserved` offers them back, one field at a time.

**Internet**

The internet policy turns the internet **off**, and says why, when:

- `util/internet_policy.json` has a key this build does not know (a typo such as
  `block_domain` used to be ignored, which dropped the block list);
- `util/internet_access.json` is unreadable, or its `enabled` is not a real boolean;
- an entry is a wildcard (`*.example.com`; a domain already covers its subdomains), or a symbol
  or emoji domain that IDNA 2008 rejects (rewrite it in its `xn--` form).

A robots.txt that cannot be read (a 5xx, a 429, a timeout) now refuses the fetch instead of
allowing it; a missing one (a 4xx) still means no restrictions.

**Modes and host tools**

- **The agent can only lower its own capability.** Its `mode_switch` tool refuses any switch
  that gains capability, including passive → active, which 1.3.1 still allowed, and a mode
  request from the robot runtime must lower capability. The operator's grant is the new launch
  flag `--operational-mode passive|active|singularity`, which needs an explicit `--mode` and is
  refused with `--sim`, `--research`, `--benchmark` and `--foundry`. `singularity` is reachable
  only this way. See [operating modes](/concepts/operating-modes/#since-132-capability-goes-down-not-up).
- **Host tools get a clean environment.** `bash`, `execute_file`, `run_tests`, `git_diff` and
  `git_commit` no longer see your API keys, `MAXIM_*`, `SSH_AUTH_SOCK` or `GIT_*` variables, so
  SSH signing and git over SSH stop working from them, and they run inside the mode's allowed
  directories. `git_commit` is now opt-in, like `git_diff`: set `MAXIM_ALLOW_GIT_COMMIT=1`.

**Internals that moved.** `agent_loop`'s helpers moved to `maxim.runtime.loop_setup`,
`maxim.runtime.substrate_proposal` and `maxim.runtime.loop_gates`, with no re-export. A custom
tool registry must provide `tool_descriptions()`.

The engine's
[1.3.2 release notes](https://github.com/dennys246/Maxim/releases/tag/v1.3.2)
and [changelog](https://github.com/dennys246/Maxim/blob/main/CHANGELOG.md) have the complete
list, including entity file format 1.1, which 1.3.1 cannot read.

## Upgrading to 1.3.1

```sh
pip install --upgrade pymaxim
```

1.3.1 changes some behaviour on purpose. If you call the Python memory API, share
substrate, or run the agent from the CLI or `maxim.run()`, check these first:

- **Memory capture needs an `encoding=` argument.** `Hippocampus.capture()`,
  `capture_from_loop()` (and its async form) and `store()` now require a keyword-only
  `encoding=`, which records what the capture was measured with. A 1.3.0 call without
  it raises `TypeError`. If you measured nothing, say so:
  `encoding=EncodingSignals.unmeasured("api")`, with
  `from maxim.memory.encoding import EncodingSignals`. `capture_from_loop()` also needs
  `situation=`. See the [Hippocampus example](/systems/hippocampus/#capturing-a-memory).
- **Passive mode is now enforced.** The plain CLI agent and `maxim.run()` start in
  passive mode, as before, but passive now refuses the tools that act on the host
  (`bash`, `edit_file`, `git_commit`, `run_tests`, `execute_file` and others). Say or
  type "maxim active" to switch. See [operating modes](/concepts/operating-modes/#enforced-since-131).
- **Sharing substrate:**
  - `maxim hive pull` needs `--receiver-agent-id` for a release in the new format;
  - `hive pull` and `hive contribute` need `--api-key` for a remote or LAN Oasis (the
    local leader key is sent only to an Oasis on this machine);
  - `maxim substrate export --sign` needs `--license`, and a signing key you used
    before 1.3.1 needs `--release-sequence N` once;
  - `maxim oasis publish` needs `--queen-key`, and release ids are now digests of the
    signed payload, so re-pin any `--release <id>`;
  - a newly added Oasis refuses legacy v1 signatures unless you run
    `maxim hive trust <name> --accept-v1`.

  The [Oasis guide](/guides/oasis/) has the full, runnable flow.
- **`--session <id>`** on `maxim substrate` and `maxim hive pull` now finds a
  simulation's session under `~/.maxim/sim_reports/`, and, for `ingest` and `hive pull`,
  a `maxim.create.agent()` name under `~/.maxim/agents/`. An ID found in more than one
  place is refused.
- **`maxim.diagnose()`** runs the same checks as `maxim doctor`. On a machine configured
  as a peer, that includes real network probes.
- **Internet policy now takes effect.** An internet toggle you left off, or a
  hand-written `util/internet_policy.json`, now applies, and a policy file that cannot be
  read or has the wrong types fails closed. Web fetches the model chooses no longer go
  through `HTTP(S)_PROXY`, so they fail behind a mandatory proxy.
- **Config downgrade.** A `config.json` written by 1.3.1 carries a `memory` section that
  older builds refuse.

The engine's
[1.3.1 notes](https://github.com/dennys246/Maxim/blob/main/docs/announcements/release_1_3_1.md#upgrading)
have the complete list, including the sandbox, validation and removed internals.
