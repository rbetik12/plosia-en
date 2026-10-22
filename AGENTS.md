# Plosia

An online store for cats and cat food. A monolith: Node.js + Express, server-rendered pages plus a little JS on the frontend. Data lives in memory: restarting the server resets the shop to its initial state.

## Modules (`src/modules/`)

| Module | What it does |
|---|---|
| `catalog` | Cat and food catalog, filters, cache of filtering results |
| `cart` | Cart, promo codes (one discount per order, no more than 50%) |
| `checkout` | Checkout: courier or pickup point, payment via the MurPay gateway |
| `auth` | Sign-up, sign-in, JWT (access 15 min + refresh 30 days), lockout after 5 failed sign-ins |
| `orders` | Order history, electronic receipt |
| `mail` | Customer emails (in the demo, a test mailbox at `/mail`) |

Shared code is in `src/lib/`, stub data in `src/data/`, the frontend in `public/`.

## How to run

- `npm install && npm start` — the shop at http://localhost:3000 (and at the local network address)
- `npm run doctor` — check the environment and Sentry access

## Releases

Releases are marked with git tags: `v2.3.0`, `v2.4.0`, `v2.5.0`. **2.5.0** is currently in production; `main` after the tag holds the changes for the next release.

- release commits: `git log v2.4.0..v2.5.0 --stat`
- next release changes: `git log v2.5.0..main --stat`

## Sentry

Production errors are collected in Sentry (project `plosia`) and accessed via the `sentry` MCP server (read-only). Its config is not in the repository: each participant connects the server themselves, using the token from `.env` (`WORKSHOP.md` → Task 2). Events have the tags `http.status_code`, `endpoint` and the release `plosia@<version>`. Example query: `http.status_code:500`.

## QA team rules

`docs/qa/` — severity and priorities, risk zones, bug report template. Skills should rely on these, not on general knowledge.

## Skills

Claude Code — `.claude/skills/`, Codex — `.agents/skills/`.
