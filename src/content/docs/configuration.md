---
title: Configuration
description: Maxim's data directory layout, config files, the maxim config command, precedence chain, and environment variables.
---

This page covers where Maxim keeps its configuration and data, and how to change settings. If you haven't installed Maxim yet, start with [Installation](/installation/). For runtime flags and commands, see the [CLI Reference](/reference/cli/).

## Configuration Files

Most configuration lives in `~/.maxim/` (override with `$MAXIM_DATA_HOME`). Each file is read
from the first place in its list that has it:

| File | Purpose | Read from (pymaxim 1.3.7) |
| --- | --- | --- |
| `llm.json` | LLM model selection, quantization, per-mode response sizing | `~/.maxim/config/llm.json` |
| `robots.yaml` | Robot connection settings (type, name, timeout) | `~/.maxim/robots.yaml` |
| `whisper.json` | Audio transcription settings (model size, compute type) | `$MAXIM_WHISPER_CONFIG`, then `~/.maxim/util/whisper.json` |
| `phrase_responses.json` | Voice command mappings ("Maxim sleep" → sleep mode) | `$MAXIM_PHRASE_RESPONSES`, then `~/.maxim/util/phrase_responses.json` |
| `key_responses.json` | Keyboard shortcut bindings | `$MAXIM_KEY_RESPONSES`, then `~/.maxim/util/key_responses.json` |

**None of these is read from the directory Maxim was started in.** Since 1.3.5 that holds for
`robots.yaml` and `llm.json`, and since 1.3.7 for the response and transcription files too
([#1825](https://github.com/dennys246/Maxim/issues/1825), fixed in 1.3.7). A response or transcription file left in the launch
directory is ignored, with one warning that names where to move it (`~/.maxim/util/`). An ignored
`llm.json` gets a warning that names `~/.maxim/config/llm.json`. Through 1.3.6 the two response files were read only
from the launch directory or their environment variable, so move yours when you upgrade. In a source
checkout, the checkout's own `data/util/` copy of a response file is read after the `~/.maxim/util/`
one.

Since 1.3.7 prompt templates are not looked up in the launch directory either, and the webhook API
server no longer loads a `.env` file. If you kept its variables in one, export them in the shell or
service that starts Maxim.

## Where Data Lives

```
~/.maxim/
├── util/               # Learned state (JSON)
│   ├── hippocampus.json
│   ├── nac_state.json
│   ├── scn_state.json
│   ├── focus_learner.json
│   ├── learned_bounds.json
│   ├── fear_learning.json
│   └── ...
├── videos/             # Recorded video (MP4)
├── audio/              # Recorded audio (WAV)
├── transcript/         # Transcriptions (JSONL)
├── training/           # Motor training samples (JSONL)
├── plans/checkpoints/  # Goal tree snapshots
├── models/             # ML models
│   ├── LLM/            # GGUF language models
│   ├── MotorCortex/    # Vision-to-motor model
│   └── YOLO/           # Vision models (RTMDet-m + RTMPose-m default; YOLOv8 optional)
├── sandbox/            # Safe space for generated files
└── logs/               # Session logs
```

See [Memory Management](/reference/cli/#memory-management) for clearing learned state selectively.

## `maxim config` (canonical 1.0 path)

**New in 1.0:** the canonical way to persist Maxim's runtime preferences is the `maxim config` verb family writing to `~/.config/maxim/config.json`. The pre-1.0 environment variables below still work as per-session overrides (precedence chain: **CLI args > env vars > config.json > defaults**), but are no longer the recommended primary surface.

`maxim doctor` shows a "Resolved Config" section with every absorbed field's value + source marker — the single answer to "what does this instance think it's configured as?"

```sh
# maxim config — quick start

maxim config set role leader                       # leader / peer / solo (default solo since 1.3.2)
maxim config set proxy.allow_remote_update true    # leader: allow peer update/restart/llm (1.3.2, default false)
maxim config set llm.profile qwen2.5-32b-instruct  # default model
maxim config set llm.n_ctx 16384                   # context window
maxim config set llm.auto_download true            # consent to download a missing GGUF (read on every path since 1.3.3)
maxim config set llm.offline true                  # offline mode the process enforces: in-process lanes only (1.3.5; macOS and Linux)
maxim config set llm.max_response_tokens 256       # per-call max_tokens + prompt reserve (engine main, after 1.1.4)
maxim config set llm.deliberation_max_cycles 1     # PFC deliberation cap; 1 = one LLM call per turn (same)
maxim config set auto_spawn.llm_server true        # spawn llama-cpp-server
maxim config set auto_spawn.tunnel true            # spawn cloudflared
maxim config set cloud.session_budget_usd 2        # cap a session's cloud spend in USD (default 5; 0 = no cap)
maxim config set cloud.redaction_policy strict     # what a cloud model is sent: strict, standard (default) or relaxed
maxim config set cloud.enabled false               # stop a saved cloud model from being called
maxim config set doctor.advisory_check false       # turn off maxim doctor's security-advisory check (1.3.7, default true)

maxim config get                                   # all fields + sources
maxim config get llm.profile                       # one field
maxim config edit                                  # opens $EDITOR
maxim config path                                  # print the file path
maxim config unset llm.n_ctx                       # back to the default (since 1.3.2)
maxim config downgrade                             # on a file a newer Maxim wrote (since 1.3.2)
maxim config restore-preserved                     # get those settings back after upgrading (since 1.3.2)
maxim doctor                                       # "Resolved Config" section
```

**Since 1.3.2 the file holds exactly the settings you chose** (config format 1.3). `config set`
pins a value even when it equals the default, so it reads back with source `config`, and
`config unset <field>` (or `set <field> null`) returns it to the default. An older full-dump file
reads as before until its first write, which keeps only its non-default values. `config set` refuses
a file written by a newer Maxim instead of silently dropping the settings it does not know:
`maxim config downgrade` keeps what this build knows and sets the rest aside in an owner-only
`config.preserved.json`, and `maxim config restore-preserved` offers them back one field at a time,
at an interactive terminal only.

**Since 1.3.3 a missing local model downloads only with consent, on every path**
([#1343](https://github.com/dennys246/Maxim/issues/1343)). `llm.auto_download` is now that consent
on every path; before, some paths ignored it. Where Maxim cannot ask (a
notebook, CI), nothing downloads without it, so a first `maxim.run()` in a notebook no longer
downloads a model silently. Set `maxim config set llm.auto_download true`, or call
`maxim.download_model(name)`. An explicit `MAXIM_AUTO_DOWNLOAD_MODELS=0` overrides a config
`true`.

**Since 1.3.7 the `cloud.*` settings reach every cloud model**
([#2043](https://github.com/dennys246/Maxim/issues/2043)). `cloud.session_budget_usd` and `--cloud-budget` cap every router that may use a
cloud, and `cloud.redaction_policy` and `cloud.enabled false` apply to every cloud model. Claude spend
is counted in full ([#2053](https://github.com/dennys246/Maxim/issues/2053)), so a cap is reached sooner than before. A malformed
`MAXIM_CLOUD_SESSION_BUDGET` refuses the run. A command's output is withheld from cloud models under
every redaction policy. `llm.backend` chooses the engine for a local model only; a cloud model keeps
its own.

**A cloud model still runs with the default `llm.n_ctx` of 8192 tokens**
([#2045](https://github.com/dennys246/Maxim/issues/2045), open). Raise it with `--llm-n-ctx`.

**`doctor.advisory_check`** (new in 1.3.7, config format 1.8, on by default) controls the
[security-advisory check](/reference/cli/#security-advisory-check) in `maxim doctor`. An older Maxim
reads a format 1.8 file with a warning.

## Environment Variables (per-session overrides)

```sh
# Core settings

MAXIM_LLM_ENABLED=1                   # Enable LLM inference
MAXIM_LLM_PROFILE=smollm-1.7b-instruct  # Model profile
MAXIM_LLM_QUANTIZATION=Q4_K_M         # Quantization level
MAXIM_ROBOT_NAME=reachy_mini           # Robot identifier (since 1.3.5, setting it alone no longer enters the robot runtime)

# GPU control

CUDA_VISIBLE_DEVICES=""                # Force CPU-only
MAXIM_LLM_N_GPU_LAYERS=0              # CPU inference
MAXIM_LLM_N_GPU_LAYERS=-1             # All layers on GPU

# Display and audio

MAXIM_DISABLE_IMSHOW=1                 # Disable OpenCV windows
MAXIM_WHISPER_COMPUTE_TYPE=float32     # Whisper precision fallback

# Headless / adaptive runtime

MAXIM_ROBOT_TIMEOUT=5                  # Reduce robot connect timeout (default 30s)
MAXIM_PROVENANCE_VERBOSITY=1           # 0=off, 1=compact, 2=verbose
MAXIM_PROVENANCE_PERSIST=1             # 0=disable, 1=enable persistence

# Networking & diagnostics

MAXIM_ROLE=leader                      # leader / peer / solo (legacy `client` term coerces to `peer` with WARN)
MAXIM_HEARTBEAT=1                      # System health heartbeat (GPU/CPU/RAM)
MAXIM_LANE_TRACE=1                     # Per-request LLM trace + heartbeat
MAXIM_PROXY_MAX_CONCURRENT=4           # Max in-flight proxy requests
MAXIM_PROXY_RATE_LIMIT_RPM=0           # Per-peer rate limit (0=unlimited)

# Routing & downloads (peer/leader flexibility)

MAXIM_LLM_N_CTX=4096                   # Override auto-computed llama.cpp n_ctx (P4c)
MAXIM_LLM_MAX_RESPONSE_TOKENS=256      # Agent-loop max_tokens + budget reserve in one field (engine main after 1.1.4; read at loop start)
MAXIM_LLM_DELIBERATION_MAX_CYCLES=1    # Deliberation cycles per turn, default 3 in sim / 2 live (same)
MAXIM_AUTO_DOWNLOAD_MODELS=1           # Consent to download a missing GGUF — same as --auto-download; when set, it overrides llm.auto_download (0 refuses)
MAXIM_DATA_BUDGET_GB=50                # Optional soft cap on ~/.maxim disk usage
MAXIM_SKIP_REMOTE_PROBE=1              # Bypass the P6 remote-URL probe (CI escape hatch)
MAXIM_REMOTE_PROBE_CACHE_TTL_S=60      # Probe-cache freshness window (clamped 0-600)
```

## Prompt Profiles

A prompt profile is a pair of text fragments spliced into the executive agent's
prompt — nothing more. `PromptProfile` (`src/maxim/prompts/prompt_profiles.py`)
carries exactly three fields: a `name`, a `system_suffix` appended to the system
prompt, and a `context_prefix` prepended to the context block. There are no
effort tiers, no depth or LLM-call caps, and no parallelism setting.

Profiles are declared in a `prompt_profiles` block in the language-model config
(entries in `~/.config/maxim/profiles.yml` are merged in at import):

```yaml
prompt_profiles:
  exec_agent:
    system_suffix: "Prefer short, concrete answers."
    context_prefix: "Recent context follows."
```

Selection is not exposed as an option. `ExecAgent` looks for the key
`exec_agent`, then `executive`, and uses the first one present; if neither
exists, no profile is applied. There is no `--prompt-profile` flag and no
`MAXIM_PROMPT_PROFILE` environment variable in 1.1.2.

Both fields are sanitised on load: a fragment matching one of the blocked
injection patterns (`ignore safety`, `bypass safety`, `override rules`,
`disregard policy`, and similar) is dropped to the empty string and a warning is
logged, so a profile cannot be used to talk the agent out of its constraints.
