# Plosia

An online store for cats and cat food, a training project for the “AI for QA Engineers” workshop.

A Node.js + Express monolith.

## Setup

You need Node.js 22.13+ and git.

### 1. Before the workshop: download the project and install dependencies

Do this in advance: the Sentry MCP server is about 130 MB.

```bash
git clone https://github.com/rbetik12/plosia-en.git
cd plosia-en
git fetch --tags
npm install          # the shop and the Sentry MCP server
npm run doctor
```

Until you have a `.env`, `npm run doctor` will show one problem: “SENTRY_ACCESS_TOKEN is missing from .env”. That is expected: you will get the token at the workshop. All other lines should be green.

### 2. At the workshop: get the `.env`

A ready-made `.env` with Sentry access is on the host's server. The host will show the address on screen. Download the file into the project root:

```bash
curl -o .env http://<host address>:3000/env    # on Windows PowerShell, use curl.exe
```

If the download does not work, run `npm run setup` and paste the Sentry token manually.

Check again:

```bash
npm run doctor       # now everything is green
```

Open the project folder in your agent.

## Running the shop

You can open the shop on the host's machine at its local network address, or run it yourself: `npm start` → http://localhost:3000.

## If something doesn't work

| Symptom | What to do |
|---|---|
| `npm run doctor` complains about Node.js | You need Node.js 22.13+ |
| No `v2.x.x` tags | `git fetch --tags` |
| `npm install` is slow or fails | Retry on a stable network: the Sentry MCP server is the heaviest part |
| `npm run doctor`: no `SENTRY_ACCESS_TOKEN` | That is expected before the workshop. At the workshop, download the `.env` or run `npm run setup` |
| `npm run doctor`: Sentry responds 401 or 403 | The token in `.env` is wrong: download the `.env` again or ask the host for a new one |
