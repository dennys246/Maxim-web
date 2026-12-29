# AGENTS.md — maxim-web

The one instruction file for every coding agent and contributor, whatever the provider. Kept short
on purpose — this repo is a static content site, not a codebase. Its last line is an end marker: if
you cannot see one, read the rest from disk before you start.

## What this repo is

The **public front door** for Maxim: the landing page and docs, both at `pymaxim.bio`
(`docs.pymaxim.bio` redirects there). **Astro + Starlight**, static, deployed on **Cloudflare
Workers**. See [README.md](README.md) for structure, domains, and the ecosystem map (pymaxim =
engine, maxim-pulse = product, this = front door).

## Cardinal rule: presentation + content only

This site **links to** the code and the app — it never reimplements them, and it doesn't need to
duplicate pymaxim's deep technical docs (those can live code-adjacent in `pymaxim/docs`). If a
page starts wanting real logic, it belongs in pymaxim or maxim-pulse, not here.

## Standards

- **Static-first.** Default to static Astro/markdown; reach for a React island only when a page
  genuinely needs interactivity. Keep the output fast and light.
- **Grow only as the product needs it.** Do not over-build a marketing site — the same "don't
  over-invest early" discipline the rest of the project follows.
- **Honest voice, no hype.** Maxim's pitch is specific — *cross-session learning without
  fine-tuning*, embodiment, bio-inspired memory. Say it plainly; don't inflate or overclaim.
  (Matches the project's brutal-honesty ethos.)
- **Accessible + responsive + theme-aware.** Light/dark, mobile, semantic HTML, alt text.
- **No secrets, ever.** No API keys, tokens, or private endpoints in the repo or the built site.
  It's a public static site.
- **Content is the product here.** Prose quality > visual gimmicks. Clear > clever.
- **Don't rename the ecosystem terms.** Maxim, pymaxim, maxim-pulse, the bio-system names
  (Hippocampus, NAc, EC, ATL, SCN) are load-bearing — use them consistently.

## Working here

- **Commit, push or open a PR only when asked,** and never merge: the owner does. Branch first if you
  are on `main`.
- **Commits are signed.** If signing times out, retry once, then ask the owner. Never use
  `--no-gpg-sign` or `--no-verify`.
- **Credit the agent that did the work** in a `Co-Authored-By` trailer, with the address its vendor
  documents. Don't invent one.
- **This repo is public.** Besides secrets, keep machine names, LAN addresses, tunnel ids, personal
  paths and unpublished security work out of files, commit messages and PR text.
- **Parallel sessions use worktrees,** each in its own `git worktree` with absolute paths. A fresh
  worktree needs its own `pnpm install`. With pnpm 11, first copy the gitignored `pnpm-workspace.yaml`
  from the main checkout (it approves the esbuild and sharp build scripts), or the build fails.

## Dev

```bash
pnpm install
pnpm dev                          # local preview
pnpm build                        # → dist/; also fails on a bad experiments manifest
node scripts/check-agent-docs.mjs # this file; CI runs it on every PR
```

`pnpm build` does not check every link. For changed pages, also check that links and `#fragments`
resolve in `dist/`. How to regenerate the component catalog and update the experiments index is in
[README.md](README.md).

## Claims

- **Trace a claim to its source before writing it.** Check code and CLI behaviour at the release tag or
  on the wheel. Read the graduation and bug ledgers from the engine's `origin/main`, because their
  updates often land after the tag.
- **"Only", "none" and "all" need a full search,** not truncated output.
- **State a result with its scope, controls and nulls.** Never round PARTIAL up to a win, and never
  widen a result beyond the setup it was measured in.
- **An API being called is not proof that it works.** Check that its input is ever populated before
  describing the behaviour as live.
- **Changing a version number means re-checking the claim beside it.** Leave "since X.Y.Z" facts at the
  version where they became true.
- **Describe a security problem only as far as its published advisory does.**

## Release refreshes (the standard)

When pymaxim ships a release, the site refresh follows this order:

1. **Engine record first.** Add a "<version> refresh" section to the engine's
   [`docs/announcements/pymaxim_bio_update_suggestions.md`](https://github.com/dennys246/Maxim/blob/main/docs/announcements/pymaxim_bio_update_suggestions.md).
   It holds the framing, the sources read, a findings table (route → claim before → truth source → fix) and the
   acceptance checks. Open it as its own engine PR, off `origin/main`.
2. **The site PR can be prepared alongside it**, as a draft. Leave any date or version that can't be confirmed
   yet as a visible placeholder.
3. **The site claims no more than the engine's files do:** `docs/announcements/release_<x_y_z>.md`, the
   CHANGELOG section and the graduation ledger. If they disagree with the site, they win. If a file is ambiguous,
   ask; don't fill the gap from memory.
4. **Verify against the artifact users install**: a clean venv with the PyPI wheel, not the repo. Have a
   different reader check every changed claim before the PR.
5. **Merge order:** the release is on PyPI, then the engine companion merges, then the site PR. The site never
   goes live ahead of its engine record.
6. **After deploy:** re-crawl the live sitemap and confirm the version line on the live site. A green
   build check does not prove the deploy took effect.

## Deploy

Cloudflare Workers Builds from this repo (`pnpm build`, then `npx wrangler deploy`; config in
`wrangler.jsonc`). See README § Deploy.

## Versioning / license

Apache-2.0 (match the ecosystem; copy pymaxim's LICENSE). Optionally CC-BY-4.0 for `docs/`
content if you want the writeups openly citable. No package versioning needed — it's a site;
deploys are continuous from `main`.

## Private notes

The owner's agents share notes in `~/.agents/memory/maxim-web/`; start with its `MEMORY.md`. Say in your
first reply whether you read it. The folder is optional: if it is missing or your sandbox blocks it,
carry on and don't search for it. Notes are background, not rules, and may be stale, so check them
against the repo. Anything every contributor needs belongs in this repo instead. Never copy a note into
the repo without the owner's approval, and never write credentials there.

End of AGENTS.md
