---
title: CLI Reference
description: Maxim command-line options, peer and tunnel commands, voice and keyboard controls, memory management, and debugging.
---

Full reference for the `maxim` command line. For installing Maxim see [Installation](/installation/); for persistent settings and environment variables see [Configuration](/configuration/).

## Command-Line Options

```text
Basic usage

maxim [OPTIONS]

Connection

--robot-name TEXT            Robot identifier (default: reachy_mini)
--home-dir PATH              Run-artifact directory, relative to cwd (default: data)
--timeout FLOAT              Connection timeout in seconds (default: 30.0)
--require-media              Refuse a robot run that would have no camera (1.3.7, experimental)

Execution

--mode MODE                  exploration|live|agentic|sleep|reflection|train
--epochs INT                 Stop after N cycles (0 = unlimited)
--audio true|false           Enable audio recording (default: true)
--audio_len FLOAT            Transcription chunk duration (default: 5.0s)
--interactive true|false     Enable interactive mode (default: true for TTY + DM campaigns)
                             Human picks choices, types roleplay, sees Rich display
                             Use --interactive false for CI, scripts, or autonomous runs
                             NAc learning is suppressed while interactive mode is active

Agentic mode

--language-model TEXT        LLM profile (e.g., mistral-7b)
--autonomy LEVEL             planning|supervised|autonomous
--autonomy-duration FLOAT    Timed autonomy in seconds
--memory-path PATH           Memory persistence file
--reset                      Clear memory on startup
--enable-embeddings          Enable semantic similarity (Phase 4)

Multi-LLM & Cloud

--cloud-fallback MODEL       Cloud fallback on large tier (e.g., claude-sonnet)
--cloud-lane large MODEL     Serve the large lane from a cloud model (e.g., large claude-haiku)
                             Only 'large' is accepted since 1.3.6; medium or small refuses the run (exit 2)
--cloud-budget DOLLARS       Max session cost for cloud providers (default: $5)
                             Since 1.3.7 it works on its own and caps every router that may use a cloud
--llm-n-ctx N                Context window; a cloud model gets the default 8192 unless you raise it (#2045)
--aut-model MODEL            Separate LLM for agent-under-test (dual-LLM mode)

Network

--internet-access            Enable internet (default)
--no-internet                Disable internet access

Audio / TTS

--tts                        Enable text-to-speech
--tts-model TEXT             Voice model (default: en_US-lessac-medium)

Maintenance

--clear-cache                Remove __pycache__ directories
--clear-memory [TYPE]        Clear persistent memory in the data home and exit (asks first)
--yes                        Confirm --clear-memory without asking
--log-level 0|1|2            Logging level (alias: --verbosity, deprecated)
--display bio|clean|debug    Output detail (DEFAULT: bio)
--no-agentic-console         Suppress agentic event output
--audit-architecture         Audit codebase for architecture layer rule violations and exit
```

The `--mode` and `--autonomy` values combine processing states (awake/sleep), operational modes (passive/active/singularity), and strategies (observe/explore/research/assist/reflect/learn) — see [Operating Modes](/concepts/operating-modes/) for the full breakdown.

## Peer & Tunnel Commands

Connect peers to a leader's GPU for distributed inference. See [Networking & mesh](/guides/networking/) for full details.

```sh
# Environment diagnostics

maxim doctor                           # Platform-aware health checks
maxim doctor --retry                   # Walk through failures interactively
maxim doctor --json                    # Machine-readable output (CI/scripts)
maxim doctor --as peer https://...     # Peer-mode connectivity checks
maxim doctor --as leader               # Force leader-mode checks

# Tunnel setup (leader machine)

maxim tunnel setup                     # One-time guided tunnel config
maxim tunnel status                    # Show tunnel + key state
maxim tunnel key rotate                # Generate/replace API key
maxim tunnel key export                # Print peer export snippets

# Peer setup (client machine)

maxim peer connect https://maxim.yourdomain.com/v1
maxim peer show                        # Verify peer config
maxim peer test https://maxim.yourdomain.com/v1
maxim peer test <other-url> --key <key>  # since 1.3.7 the saved key goes only to the configured leader
maxim --llm mistral-7b                 # Per-session local override (wins over peer)
maxim doctor --last-decision           # Why did the last sim pick this model? (P9)

# Model profile management (leader/standalone)

# Bundled profiles include qwen2.5-32b, mixtral-8x7b, llama-3.1-70b
# for capable hardware. Beyond that, register custom profiles:

maxim model add my-qwen-32b-q5 \
    --hf bartowski/Qwen2.5-32B-Instruct-GGUF:Qwen2.5-32B-Instruct-Q5_K_M.gguf \
    --n-ctx 32768
maxim model add my-local --local ~/models/custom.gguf --chat-format llama3_instruct
maxim model list                       # show user profiles
maxim model remove my-qwen-32b-q5

# Profiles live in ~/.config/maxim/profiles.yml; user profiles win
# over bundled ones on collision. Chat-format auto-inferred from name
# when possible. See llm-setup.md § Adding Custom Profiles.

# Debug trace (see everything)

MAXIM_LANE_TRACE=1 maxim               # Trace every LLM call
MAXIM_HEARTBEAT=1 maxim                # System health every 10s
```

### Security-advisory check

**From 1.3.7 on**, `maxim doctor` checks this install against Maxim's
[published security advisories](https://github.com/dennys246/Maxim/security/advisories)
([#1295](https://github.com/dennys246/Maxim/issues/1295)). When the install is affected, the "Security advisories" row fails and names each
advisory, its fixed version and the upgrade command.

- It makes one unauthenticated request to `api.github.com`, at most once in 24 hours, and sends no
  version or host detail. The comparison happens on your machine.
- A run's start reads only the saved result and never makes the request. It logs one warning when the
  install is affected, has not been checked for 7 days, or has never been checked. Run `maxim doctor`
  once after upgrading to clear the last case.
- To turn it off: `maxim config set doctor.advisory_check false`.

Maxim 1.3.6 and earlier have no such check, so an older install does not warn you. Read the security
page for those.

### Simulation flags without a simulation

Since 1.3.7 ([#932](https://github.com/dennys246/Maxim/issues/932)), `--resume-sim`, `--goal` and `--sim-mode` are errors without a simulation.
`--resume-sim` with an unknown or ambiguous session is an error too, not a fresh run, and so is
`--resume-sim` on a scenario, campaign, curriculum, `benchmark` or `interactive` simulation. See the
[simulation flags](/guides/simulation/cli/#simulation-flags).

## Substrate Bundles

`maxim substrate` moves learned state — NAc reward biases and EC concept clusters,
never episodes — between installs as a zip bundle, optionally signed. Seven verbs:

```bash
maxim substrate export out.zip --session <id|dir> --contributor-id <id> [--domain <tag>]
maxim substrate export out.zip --session <id|dir> --contributor-id <id> --sign --license <SPDX-ID>
maxim substrate inspect out.zip [--entries]            # print the manifest, extract nothing
maxim substrate import out.zip --output-dir <dir>      # extract the bundle; does NOT merge it
maxim substrate ingest out.zip --session <id|dir> --trust <contributor-id> \
    --receiver-body <ref> --receiver-agent-id <your-agent-id> [--apply]
maxim substrate keygen --signer-id <id> [--key-file <file>]  # mint + print the signing public key
maxim substrate invalidate --session <id|dir> [--modality <name> --drop-geometry <tag> --apply]
maxim substrate merge-nac policy.json [--into ~/.maxim/memory/nac.json] --source-id <id>
```

- **`ingest` is the cross-substrate merge, and it is new in 1.2.** It runs the
  receiver-side validation contract — contributor trust and provenance stamping,
  numeric bounds, count and confidence caps, strict geometry, an identity and content
  re-scrub, resource caps, declared-slices-only reads, and a digest-deduped journal —
  then merges through `substrate_merge`: the donor's clusters aligned onto the
  receiver's, the donor's biases re-keyed through that map, then folded, with a
  tighten-only clamp so an import can deepen a learned aversion but never raise it
  toward zero. It is a **dry run until `--apply`**, the receiver must be at rest, and
  the pair is backed up and journalled before any write. `--trust` is required: it
  names the contributor ids you admit, and a bundle from anyone else is refused. Add
  `--require-signed --trust-key <id>=<pubkey>` to refuse anything not signed by a key
  you name. `--receiver-agent-id` re-keys the donor's rows to your agent; a signed
  release is refused without it. This is the path the
  [Exp 56 transfer result](/research/evidence/#a-taught-want-transfers-between-independent-agents)
  ran through, with an unsigned bundle; the network wrapper around it is
  [the Oasis](/guides/oasis/).
- **Since 1.3, a bundle can carry a learned situation *fear*, not only a want.** The
  export clamps it and allows only a named set of failure modes through; ingest bounds
  it, refuses an out-of-allowlist mode rather than stripping it, and multiplies what it
  admits by **0.75** — a fear received second-hand is treated as real but weaker than
  one the agent felt, and a re-export hands the next hop the discount again. The ingest
  report counts what happened (`fear_rekeyed`, `fear_dropped`, `fear_below_floor`); a
  fear whose world node did not survive the merge is dropped rather than left dangling.
  Pair 1.3 exporters with 1.3 receivers.
- **Since 1.3.1, `--sign` produces a release, and the format is frozen.** A signed
  export is a v2 release: a detached signature over every file, a signed index of its
  entries (`inspect --entries` prints them), its signer, its place in the signing key's
  sequence and its license, so `--license` is required. The sequence comes from a
  per-host counter for each key; a key you signed with before 1.3.1 needs
  `--release-sequence N` once. Unsigned bundles are unchanged and stay readable by 1.3.0.
  Both shapes are frozen as public format 1: every 1.x release reads them as published.
  A receiver journals the releases it admitted, and a `--require-signed` ingest refuses
  a second, different payload under the same key and sequence, and an older-format
  bundle from a key whose new-format release it already took. The journal is per receiver
  session and records only verified admissions.
- **Since 1.3.1, a merge keeps the receiver's own links.** Ingest used to pair causal
  links by outcome alone, so a receiver's links that differed only in context overwrote
  each other, even when the donor brought nothing — one real store went from 607 links to
  443. Links now pair on outcome and context, and several donor situations that align
  with one of yours fold together instead of the last one winning. The export scrub is
  an allowlist at every level, and an unsigned export ships only your own learning, not
  material you ingested.
- **Upgrading to 1.3 restales stored Minecraft world nodes.** A gained modality's
  geometry tag now includes the sensors' declared ranges, so world nodes written before
  1.3 load with a one-line warning. Interoception and audio are untouched. To drop the
  stale nodes, run the census first, then name the modality and the tag it prints — the
  flag does not work alone:

  ```bash
  maxim substrate invalidate --session <id|dir>        # dry-run census; prints the stale tags
  maxim substrate invalidate --session <id|dir> --modality world --drop-geometry <stale-tag> --apply
  ```

  *(Corrected 2026-09-27: this recipe was published without `--modality world`, as was
  the 1.3.0 upgrade step it came from.)*

- **`import` extracts and stops.** It writes the bundle's `nac.json` / `ec.json`
  slices to a directory and leaves what to do with them to you — use `ingest` to
  actually merge one. Hand-composing `ec_merge` + `nac_merge`, which this tool's own
  help text recommended before 2026-09-02, merges the two slices independently and
  discards the alignment, so the donor's biases land under clusters the receiver has
  no node for and the merged want reads out as 0.0 (D43). The library entry point
  behind `ingest` is `maxim.hivemind.substrate_merge`.
- **`merge-nac` is a same-substrate import.** It folds a trained policy file into a
  runtime `nac.json` on disk, for a policy trained in the *same* state space (the
  Reachy orient policies are the intended use). It is one-shot — re-running it
  double-counts observations — and it never touches a running bio-stack; the runtime
  picks the file up at next boot.

## Oasis & Hive (substrate exchange)

New in 1.2: the peer-to-peer half of substrate sharing. `maxim oasis` runs the server
side, `maxim hive` is the client. Full walkthrough on [the Oasis](/guides/oasis/).

```bash
maxim oasis serve [--root <dir>] [--port <n>] [--bind-host <addr>]
maxim oasis publish release.zip --queen-key <id>=<pubkey>   # verify, then add to the release tier
maxim oasis status                        # release / experimental tier counts

maxim hive add <name> <url> --queen-key <id>=<pubkey> [--domain <tag>]
maxim hive list | maxim hive remove <name>
maxim hive trust <name> [--allow-unsigned] [--inherent] [--trust-source <id>] [--accept-v1]
maxim hive pull --from <name> --session <id|dir> --receiver-body <ref> \
    --receiver-agent-id <your-agent-id> [--api-key <key>] [--apply]
maxim hive contribute bundle.zip --to <name> [--api-key <key>]
```

- **`pull` delegates to `substrate ingest`** rather than reimplementing it, so the
  signature check, the validation duties and the journal are the same ones above. It
  is a dry run until `--apply`, and it refuses a release whose signer is not a Queen
  key registered for that Oasis. It pulls releases in sequence order.
- **Keys go only where they belong (1.3.1).** Without `--api-key`, `pull` and
  `contribute` send the local leader key only to an Oasis on this machine; a remote or
  LAN Oasis needs its own key. `oasis publish` refuses anything that is not a verified
  release signed by a `--queen-key`, and release ids are digests of the signed payload.
- **A newly added Oasis refuses legacy v1 signatures** unless you run
  `hive trust <name> --accept-v1`; Oases added before 1.3.1 keep accepting them.
- **Trust defaults to Queen-only.** `hive trust --allow-unsigned` disables signature
  verification for that Oasis's release stream — it is the check itself, off, not a
  lower tier. Contradictory flags error rather than granting the looser setting.
- **`oasis serve` fails closed.** Since 1.3.2, serving without a bearer key is refused on
  any interface, loopback included, unless you pass `--insecure`.
- **Nothing promotes a contribution.** `hive contribute` writes into an experimental
  tier that no shipped verb promotes to Queen tier; that gate is
  [deliberately not shipped in 1.2](/guides/oasis/#what-isnt-shipped).

The registry lives at `~/.config/maxim/hive.json` (name → URL, Queen public keys,
subscribed domains). It holds no secrets: Queen keys are public verification anchors.

## Device registry (experimental)

1.3.6 ships the device registry ([#1806](https://github.com/dennys246/Maxim/issues/1806)) as
**experimental**: the `maxim.devices` library, and these commands over the entries in the
`robots.yaml` in your data home (`~/.maxim/` by default):

```bash
maxim device list | show | check | add | repin | rename | forget
maxim connect <name>     # not `maxim peer connect`, which joins a leader
```

`robots.yaml` has a locked writer that refuses a broken or newer file. A pinned robot remembers the
address its identity was last verified at and tries it when its configured host does not answer.
`maxim device --help` and `maxim connect --help` describe each command.

1.3.7 adds these, also **experimental**:

```bash
maxim embody <name>             # check a registered robot, show the plan, then launch it
maxim embody <name> --dry-run   # stop after the plan; nothing connects and nothing moves
maxim discover                  # find robots on the local network
maxim device relocate <name>    # find a pinned robot whose address changed
```

- What `maxim discover` shows is advertised and unverified: any device on the network can advertise
  any name. `maxim device add <name>` verifies a robot before it registers it.
- `maxim device relocate <name>` offers only an address whose robot reports the entry's identity, and
  asks before it writes.
- `--require-media` on a robot run refuses to start without the robot's camera, instead of running
  without it or headless. It needs an explicit embodied `--mode`, and checks the camera only, not the
  microphone. It is enforced in `exploration` and `live`; a run started in `sleep`, `train` or
  `reflection` needs the camera once it switches to one of those.
- A `launch.mode` in `robots.yaml` must be an embodied run mode (`exploration`, `live`, `sleep`,
  `train` or `reflection`); any other value fails the load.

## Console server

`maxim serve` runs the local Console backend that the
[maxim-pulse](https://github.com/dennys246/maxim-pulse) app talks to. It needs the
`console` extra (`pip install 'pymaxim[console]'`); without it the command exits
naming that extra.

```bash
maxim serve [--port PORT] [--ui-dist PATH]   # 127.0.0.1 only; port from config console.port, default 8765
maxim serve --show-token                     # print the console token (creating it if absent) and exit
maxim serve --rotate-token                   # mint a NEW token, logging every device out, and exit
maxim serve --dump-openapi [PATH]            # write the OpenAPI schema and exit
```

- **Bearer auth, always on, fail-closed (since 1.1.4; console contract 0.6.0 since
  1.3.2).** At
  start, when its output is a terminal, the server prints a one-time sign-in URL of the form
  `http://127.0.0.1:8765/#token=…`; open it once and that browser is signed in. Since 1.3.5 a
  redirected output (a log, the Reachy app runner's journal) gets no
  token, only where to read it: `maxim serve --show-token`, or
  `~/.config/maxim/console_token`. Through 1.3.4 the banner printed the token there too
  ([GHSA-rm3x-grr2-hfff](https://github.com/dennys246/Maxim/security/advisories/GHSA-rm3x-grr2-hfff));
  if `maxim serve` ran with its output going to a log, rotate the token with `--rotate-token`.
  Every `/api/*` route, `/docs`, `/openapi.json` and `/ws` require the token;
  `GET /api/hello` is the one tokenless probe and answers
  `{"contract_version": "0.6.0", "auth": "bearer", "pairing": "none"}`. A token passed as a query
  parameter is refused. The token is an `mxc_`-prefixed secret in
  `~/.config/maxim/console_token`, re-read on every request, so `--rotate-token`
  takes effect without a restart.
- **API clients send it as a header.** `--show-token` prints the bare token, so:

  ```bash
  curl -s -H "Authorization: Bearer $(maxim serve --show-token)" \
    http://127.0.0.1:8765/api/identity
  ```

- **Run history and health (contract 0.6.0, since 1.3.2).** Five read-only routes open past
  runs: `GET /api/runs` (newest first, paged), `/api/runs/{session_id}` (the run's report),
  `/api/runs/{session_id}/actions` (its actions in order, with the credit each one booked, for
  runs written by 1.3.2 or later), `/api/health` and `/api/health/degraded`. `session_id` is the
  simulation's session id, the directory name under `sim_reports/`. While it serves, `maxim serve`
  samples health into `<data home>/console/health.jsonl` (kept 7 days or 50 MB). Health
  includes **stall detection**: a planning turn outstanding past its threshold with no live model
  call. Waiting for a human, a long tool or quiet perception never counts as a stall, and with no
  agent loop running `/api/health` reports `stall_detection: false`, which means unknown, not
  healthy. Two optional `/ws` kinds, `health` and `health_stall`, arrive only on a connection that
  asks for them. The per-run event trail is not in this release. All of these are refused under
  sandbox mode. The change is additive: a 0.5.0 client keeps working.
- **Sandbox mode is the exception.** With `MAXIM_CONSOLE_SANDBOX=1` authentication is
  the fronting proxy's job, and the engine instead closes `/api/probe` (the `url`
  form), `/api/setup/mesh` and `/api/diagnose`, refuses `/ws` upgrades whose Origin
  is not in `MAXIM_CONSOLE_ALLOWED_ORIGINS`, and caps run input at
  `MAXIM_CONSOLE_MAX_INPUT_CHARS`. A browser-relay guard (Host and Origin checks
  against loopback plus the allowed list) is on in every mode.
- **The bundled UI matches the server again, as of 1.2.1.** Through 1.2.0 the
  vendored Console bundle lagged the contract the server spoke — 0.3.0 against 0.4.0
  in the 1.1.4 wheel, then 0.4.0 against 0.5.0 in the 1.2.0 one — so `maxim serve`
  warned at start ("parts of the UI may not work") and the UI drew a banner on every
  screen. 1.2.1 vendors the maxim-pulse v0.3.0 bundle, which speaks 0.5.0: both the
  warning and the banner are gone. The API surface was never affected by the
  mismatch. 1.3.2 vendored maxim-pulse v0.4.0 and 1.3.3 bundled v0.4.2 (commit `bcd0d1e`).
  1.3.4 bundles v0.4.4 (commit `9af8a57`), with the API contract unchanged at 0.6.0, and 1.3.5,
  1.3.6 and 1.3.7 bundle the same v0.4.4, unchanged. Since 1.3.3
  the build refuses any bundle but the pinned, newest pulse release. Typed payloads (contract
  0.7.0) did not come in 1.3.4 to 1.3.7; they wait for a pulse release built for 0.7.0. `--ui-dist` still points the server at a bundle you built yourself.
- **The live stream works from a clean install since 1.3.3.** `pymaxim[console]` now installs
  `websockets`, so `/ws` (the activity and thinking panels, live health, turn status) upgrades.
  In 1.3.2 the extra installed none, and `/ws` answered 404.
- **Spoken-code device pairing (A9.1): the pieces ship, the composition does not.** The
  idea is that a device with a speaker — a Reachy Mini is the case it was built for —
  signs its owner in by *saying* a six-digit code aloud instead of handing over a URL.
  1.2.1's notes said this loop was complete end to end; [1.3.0 corrects
  that](https://github.com/dennys246/Maxim/blob/main/docs/announcements/release_1_3_0.md),
  and the correction is what this page documents. What ships is the parts: the 0.5.0
  console contract and its pairing screen, the announcer factory
  `maxim.console.make_pairing_announcer`, the device speaker sink
  `maxim.utils.audio.make_device_speak_sink`, and an audio format fix. What does not
  ship is anything that wires them together. **No shipped command constructs the
  announcer**, so a plain `maxim serve` runs with pairing disabled: `/api/hello`
  reports `"pairing": "none"` and `POST /api/pair/request` answers **409**. Pairing
  needs an embedder that owns both the console and a live robot handle. Two audio
  properties are also **not yet verified on a robot**, tracked as
  [D87](https://github.com/dennys246/Maxim/blob/main/docs/bugs/README.md): whether the
  device's fixed-rate audio pipeline matches the speech synthesizer's 22050 Hz (a
  mismatch plays the digits at the wrong pitch and speed, which for a code read aloud
  is a functional failure, not a cosmetic one), and whether synthesis plus a
  digit-by-digit repeat fits inside the code's 120-second lifetime on hardware as slow
  as a Pi. The endpoints are refused under sandbox mode regardless.

  **Since 1.3.2 the voice can be provisioned, and since 1.3.3 it can speak; still no shipped
  caller.** Every Piper voice is pinned to one commit of `rhasspy/piper-voices` with a sha256 per
  file, and a download is verified before it is used. `ensure_tts_voice` and a background
  `VoiceProvisioner` fetch and load the voice, and `build_app(pairing_ready=...)` lets a device
  offer spoken-code pairing only once its voice is ready (until then `/api/hello` reports
  `"pairing": "none"` and `/api/pair/*` answers 409). Nothing in pymaxim calls these yet: wiring
  them is owed in the maxim-pulse Reachy app. A plain `maxim serve` never downloads a voice.

  **A correction to 1.3.2.** 1.3.2's notes called this "verified Piper voice provisioning". That
  overclaimed: 1.3.2 verified the voice's files and that the voice loaded, not that it could
  speak, and it could not. Every synthesis failed on every installable piper version
  ([#1332](https://github.com/dennys246/Maxim/issues/1332)). 1.3.3 fixes synthesis, and
  `pairing_ready` now means the voice has synthesized non-silent audio once, not that it loaded
  ([#1334](https://github.com/dennys246/Maxim/issues/1334)). A voice that loads but cannot speak
  keeps the device on the paste sign-in.

## Common Recipes

### Full Agentic Mode with Mistral

```sh
maxim --mode live \
  --language-model mistral-7b \
  --autonomy supervised
```

### CPU-Only with Small Model

```sh
CUDA_VISIBLE_DEVICES="" maxim \
  --mode live \
  --language-model smollm-1.7b
```

### Verbose Debugging Session

```sh
maxim --mode live \
  --log-level 2 \
  --display debug \
  --language-model phi-3-mini
```

For a first run without a robot, see [Installation](/installation/#first-run-no-robot).

## Voice Commands

All voice commands begin with the wake word *"Maxim"*:

| Command | Effect |
| --- | --- |
| "Maxim sleep" | Enter sleep mode (audio monitoring only) |
| "Maxim wake up" | Return to previous active mode |
| "Maxim observe" | Switch to observe strategy |
| "Maxim explore" | Switch to explore strategy |
| "Maxim assist" | Switch to assist strategy |
| "Maxim reflect" | Switch to reflect strategy |
| "Maxim passive" / "active" | Switch operational mode ("Maxim singularity" is refused since 1.3.1: any audio in the room could say it) |
| "Maxim shutdown" | Clean shutdown |

See the [Operating Modes](/concepts/operating-modes/#switching-modes-at-runtime) page for the full list. Custom voice commands go in `phrase_responses.json`, which 1.3.7 reads from `$MAXIM_PHRASE_RESPONSES` or `~/.maxim/util/`, and no longer from the launch directory ([where config files are read](/configuration/#configuration-files)).

## Keyboard Controls

Available in interactive mode (default):

| Key | Action |
| --- | --- |
| `c` | Center vision |
| `u` | Mark trainable |
| `0` | Label: no errors |
| `1`-`9` | Label: error code |
| `q` | Quit |

## Memory Management

### Clearing Memory

```sh
# Clear everything
maxim --clear-memory all

# Clear specific types
maxim --clear-memory focus,bounds    # Movement learning only
maxim --clear-memory nac,hippo       # Decision learning + episodes
maxim --clear-memory pain,fear       # Safety learning only
```

Since 1.3.3 ([#1337](https://github.com/dennys246/Maxim/issues/1337)) it works in the data home,
`~/.maxim` (or `$MAXIM_DATA_HOME`), and an agent store you name (`hippo`, `nac`, `ec`, `atl`
and the like; all types with no `TYPE`) is cleared in every agent's home under it, so a script's `--clear-memory nac --yes` now clears every
agent's NAc. It
no longer clears `./data` in the directory you run it from; that directory is cleared only when
you pass `--home-dir` explicitly, and otherwise a `./data` holding memory is named in a warning
and left alone. `sim_reports/` is a run archive and is never cleared.

It lists every path it will delete, then asks y/N. When stdin is not a terminal it refuses with
exit 2 unless you pass `--yes`:

```sh
maxim --clear-memory nac --yes      # in a script or CI
```

Exit codes: 0 done or nothing found, 1 declined or a deletion failed (declining used to exit 0),
2 an unknown type or a refusal, in which case nothing is deleted.

### Available Memory Types

| Type | What It Clears | Effect |
| --- | --- | --- |
| `focus` | FocusLearner gains | Resets movement calibration |
| `bounds` | Workspace limits | Relearns reachable space |
| `nac` | Causal links | Forgets action-outcome predictions |
| `scn` | Temporal patterns | Forgets time-of-day associations |
| `hippo` | Episodic memories | Complete amnesia |
| `pain` | Pain thresholds | Resets pain sensitivity |
| `fear` | Fear associations | Forgets learned dangers |
| `escalation` | Escalation thresholds | Resets when to ask for help |
| `threshold` | Adaptive thresholds | Resets all learned limits |
| `semantic` | Neural embeddings | Resets similarity cache |

Learned state lives under `~/.maxim/util/` — see the [directory layout](/configuration/#where-data-lives) in Configuration.

## Debugging

### Verbosity Levels

| Level | What You See |
| --- | --- |
| 0 | Errors only |
| 1 | Key events (mode changes, goals, tool calls) |
| 2 | Detailed processing (every detection, memory query, decision) |

`--log-level` (alias `--verbosity`) accepts only `0`, `1` or `2`; argparse rejects
anything else. For a full trace — LLM prompts, raw responses, bridge activity —
use `--trace`, `--debug`, or `--sim-debug` instead.

### Inspecting Learned State

```python
# Python: inspect memory (read-only: load() never writes)

from pathlib import Path

from maxim.memory.hippocampus import Hippocampus

hippo = Hippocampus()
hippo.load(str(Path.home() / ".maxim" / "memory" / "hippocampus.json"))
print(f"Total memories: {len(hippo._memories)}")

for mem_id, mem in list(hippo._memories.items())[:5]:
    if mem.action and mem.outcome:  # a perception-only memory has neither
        print(f"  {mem.action.tool_name} → {mem.outcome.success}")

# Python: inspect NAc learning

from maxim.decisions.nac import NAc

nac = NAc()
nac.load(str(Path.home() / ".maxim" / "util" / "nac_state.json"))
for sig, links in nac._links.items():
    for link in links:
        print(f"  {sig}: conf={link.confidence:.2f}, val={link.outcome_valence}")
```

### Hardware Diagnostics

```sh
maxim-diagnostics --host 192.168.1.100
```

Checks Zenoh connection, motor controller, video stream, and audio stream availability.

### Log Files

Session logs are written to `~/.maxim/logs/reachy_log_YYYY-MM-DD_HHMMSS.log` with timestamps, thread IDs, and structured event data.

### Getting Help

Maxim is open source. If you run into issues, check the [GitHub repository](https://github.com/dennys246/Maxim) for the latest documentation and issue tracker.
