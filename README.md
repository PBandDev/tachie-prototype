# Tachie — prototype

> Cast any character on Civitai. One scene plays — then **Recast** swaps an actor and the same scene runs with a different LoRA.

Vertical slice for the [Civitai Apps Launch Partner](https://civitai.red/articles/30470) application. Proves the **Recast** mechanic against the real Civitai catalog.

**Live design doc:** [`DESIGN.md`](../DESIGN.md) (parent repo).

## What this proves

§15.1 of `DESIGN.md` is the contract:

1. **Cast picker** — searches real character LoRAs via the Civitai Site API.
2. **One scene generates** — dialogue streams instantly; sprites + BG fill the stage.
3. **Recast** — swap one slot, the same scene re-runs with a new actor.

Everything else from the roadmap (hub, fork, payments, voice, Tier-B/C, multi-scene, save/load) is **out of scope** for this slice.

## Stack

Next.js 15 (app router) · React 19 · TypeScript strict (no `any`, no `unknown`, no ignores) · Tailwind 4. Single page. No DB. Cast state in URL params (`?a=&b=`). Civitai endpoints called server-side only.

## Setup

```sh
pnpm install
cp .env.example .env       # optional — see below
pnpm dev
```

Open <http://localhost:3000>.

## Civitai API key

`CIVITAI_API_KEY` is **optional** for this slice:

- **LoRA search** uses the public Site API; works without a key (rate-limited).
- **Dialogue streaming** uses the Civitai orchestrator chat completion endpoint when the key is set; otherwise a hardcoded cafe meet-cute script is fake-streamed so the demo still runs end-to-end.
- **Sprites** are the LoRA's own preview image from Civitai. Real orchestrator image gen (sprite per character per scene state, plus BG) is the v1 follow-up — endpoints are wired but not invoked in this slice.

Get a key at <https://civitai.com/user/account> → API Keys.

## Notes

- NSFW: opt-in toggle in the cast picker. Per-LoRA flags inherit from Civitai (Site API `nsfw` field).
- Every cast member sprite links back to its Civitai model page — credit + free distribution for LoRA creators.
- TypeScript strict: `pnpm typecheck`.
