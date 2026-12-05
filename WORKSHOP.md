# Workshop: writing QA skills for Plosia

Teams of 3–4 people. One person at the keyboard; the others write rules, prepare inputs and check the results. Any tool works: Claude Code, Codex, Cursor or another agent.

Before you start, the project should be ready as described in the [README](README.md#setup): dependencies installed, `.env` downloaded, `npm run doctor` green.

## What's inside

```
src/
  modules/        catalog, cart, checkout, auth, orders, mail — the monolith's modules
  lib/            shared code: errors, JWT, money, HTML templates
  data/           cats, food, promo codes, pickup points, demo orders
  workshop/       .env distribution from the host's server and the error seeding mode for Sentry
public/           styles, JS and photos
scripts/          setup, doctor, seed-sentry
docs/qa/          QA team rules: severity, priorities, risk zones
.claude/skills/   Claude Code skills (example: bug-report)
.agents/skills/   Codex skills
SKILL_TEMPLATE.md SKILL.md template
```

Releases are git tags `v2.3.0`, `v2.4.0`, `v2.5.0`. 2.5.0 is in production.

## Test data

| What | Value |
|---|---|
| Customer | `qa@plosia.dev` / `qa123456` |
| Customers with order history | `murka@plosia.dev`, `barsik@plosia.dev`, `sonya@plosia.dev` — password `meow1234` |
| Locked account | `locked@plosia.dev` / `meow1234` |
| Card: successful payment | `4242 4242 4242 4242`, any future expiry date, any CVC |
| Card: declined by the bank | `4000 0000 0000 0002` |
| Promo codes | `MEOW10`, `MURR15` (from 2,000 ₽), `KITTEN50`, `SUPERCAT70`, `FISH300` (from 1,500 ₽), `AUTUMN25` (expired) |
| Customer emails | http://localhost:3000/mail |

Photos are from Wikimedia Commons under free licenses; the authors are listed in [`public/img/CREDITS.md`](public/img/CREDITS.md).

## Task 1. The `regression-plan` skill

**Input:** real release commits from git. The skill fetches them itself from a request like “make a regression plan for release 2.5.0”.

**Output:**

- **Risk zones** — what could break in the release and why
- **Affected modules** — where in the monolith the changes land
- **Prioritized cases** — P1 must test, P3 if time allows
- **What can be skipped** — untouched areas, each with a reason

Build on the team's rules: `docs/qa/risk-zones.md`, `docs/qa/severity.md`.

**Acceptance criteria:** the plan uses the module priorities from [`docs/qa/risk-zones.md`](docs/qa/risk-zones.md) (1. Payment → 7. Emails): risk zones and affected modules are ranked in that order, and case priorities follow it.

## Task 2. The `sentry-500-report` skill

### Part 1. Connect Sentry MCP

There is no ready-made config in the project: connect the `sentry` server to your agent yourself. Parameters, commands and manual setup are in the [README](README.md#2-connect-sentry-mcp).

Setup is complete when the agent sees the `sentry` server and its tools (`/mcp` in Claude Code and Codex, Customize in Cursor) and answers “how many 500s were there in Sentry this week?” with numbers from Sentry.

### Part 2. Write the skill

**Input:** 5xx issues from Sentry for a period, via the connected Sentry MCP, with read-only access.

**Output:**

- **Summary** — how many errors and what's on fire
- **Table** — endpoint, events, users, priority P1–P3
- **Bonus:** use the commits to find the likely culprit for each error

**Acceptance criteria:** the report finds around **300** errors with status 5xx in Sentry.

Sentry tips:

- `search_issues` — a list of issues with user counts; `search_events` — counts and groupings (dataset `errors`).
- Query syntax: `http.status_code:500`, `level:error`, `release:plosia@2.5.0`, `firstSeen:-7d`, `environment:production`.
- Events have the `http.status_code` and `endpoint` tags.

## Task 3 (optional, advanced). The `sentry-test-cases` subagent

For teams that finish early. You need the Sentry MCP connection from [Task 2, Part 1](#part-1-connect-sentry-mcp).

A subagent works in its own context. It reads through Sentry events, stack traces and code, then sends only its result back to the main conversation. Ask “write test cases for this week's Sentry errors” and the main chat gets test cases back, without hundreds of lines of raw events.

**Input:** 5xx issues from Sentry via Sentry MCP, the shop code, and the local shop at http://localhost:3000.

**Output:** one test case per issue:

- **Title and Sentry issue**: ID, number of events, number of users
- **Priority**: per [`docs/qa/severity.md`](docs/qa/severity.md)
- **Preconditions**: account, cart contents, promo code and card, taken from the [test data](#test-data)
- **Reproduction steps**: numbered, either in the UI or as API requests to localhost:3000
- **Expected result**: how the shop should behave
- **Actual result**: the status code and error from Sentry
- **Reproduced locally**: yes or no, and if no, why not

**Where to put it:** in Claude Code, `.claude/agents/sentry-test-cases.md` (`/agents` generates a skeleton). In other tools, check their docs for subagents. If yours has none, build it as a skill instead.

Tips:

- In the frontmatter, `description` tells the main agent when to hand work to the subagent. `tools` should list only what the subagent needs: Sentry read tools, code reading and requests to localhost.
- A Sentry stack trace and the `endpoint` tag lead you to the code. The code tells you which data triggers the error.
- Restarting the shop resets its state, so check each case on a freshly started shop.

**Acceptance criteria:**

- the main conversation receives only test cases, with no raw Sentry events
- a teammate who hasn't looked at Sentry follows the steps on a freshly started shop and gets the same 5xx error in at least 3 cases
- when a case can't be reproduced locally, the subagent says so and gives the reason instead of making up steps

## Where to put skills

```
Claude Code:                  Codex:
.claude/skills/               .agents/skills/
└── regression-plan/          └── regression-plan/
    └── SKILL.md                  └── SKILL.md
```

Skeleton: [`SKILL_TEMPLATE.md`](SKILL_TEMPLATE.md). An example of a finished skill: `.claude/skills/bug-report/`.

## A skill is ready if…

In test runs:

- [ ] it triggers on an ordinary phrase, without the skill's name
- [ ] it has been run on 2–3 different inputs
- [ ] results are noticeably better with the skill than without it

In SKILL.md:

- [ ] description: what it does and when to activate it
- [ ] it has steps, a format and an output example
- [ ] it says what to do when data is missing

## Presentation (3–4 minutes per team)

1. Show your SKILL.md: description, steps, format, and why you wrote it this way.
2. Run it live with an ordinary phrase, on Plosia data.
3. Talk about the failures: where the model went wrong and which rule fixed it.

## If something doesn't work

Problems with installation, `.env`, `npm run doctor` or connecting Sentry MCP: see the [README](README.md#if-something-doesnt-work).

| Symptom | What to do |
|---|---|
| Sentry is empty | Check the period: events cover the last 10 days |
