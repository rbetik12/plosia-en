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

Until you have a `.env`, `npm run doctor` will show one problem: “SENTRY_ACCESS_TOKEN is missing from .env”. That is expected: the token will be posted in the workshop's Telegram channel. All other lines should be green.

### 2. Connect Sentry MCP

For Task 2 your agent needs the `sentry` MCP server: it uses it to read production errors. There is no ready-made config in the project, so connect the server to your agent yourself. Here is everything you need:

| What | Value |
|---|---|
| Server | npm package `@sentry/mcp-server@0.42.0`. Already installed after `npm install` |
| Token | `SENTRY_ACCESS_TOKEN` from your `.env`, read-only. It is passed to the server as an environment variable with the same name |
| Organization and project | `rbetik` and `plosia`: the `--organization-slug` and `--project-slug` flags |
| Tools | `--skills=inspect`: search and read only |

How to add an MCP server: [Claude Code](https://code.claude.com/docs/en/mcp) · [Codex](https://developers.openai.com/codex/mcp) · [Cursor](https://cursor.com/docs/context/mcp).

Sentry's official MCP setup guide: [Sentry MCP](https://mcp.sentry.dev/?transport=stdio&ide=claude-code) (OPENAI_API_KEY is not needed)

Keep the token in your agent's local settings: for Claude Code that is `.mcp.json` in the project, for Codex `~/.codex/config.toml`, for Cursor `.cursor/mcp.json` in the project.

Setup is complete when the agent sees the `sentry` server and its tools (`/mcp` in Claude Code and Codex, Customize in Cursor) and answers “how many 500s were there in Sentry this week?” with numbers from Sentry.

<details>
<summary>Stuck? Ready-made commands</summary>

Replace `<token>` with the token from `.env`. Run the commands from the project root so that `npx` uses the already installed package.

**Claude Code**

```bash
claude mcp add sentry -e SENTRY_ACCESS_TOKEN=<token> -- npx -y @sentry/mcp-server@0.42.0 --skills=inspect --organization-slug=rbetik --project-slug=plosia
```

Restart `claude` and check with `/mcp`.

**Codex**

```bash
codex mcp add sentry --env SENTRY_ACCESS_TOKEN=<token> -- npx -y @sentry/mcp-server@0.42.0 --skills=inspect --organization-slug=rbetik --project-slug=plosia
```

Restart `codex` and check with `/mcp`. If the server does not start in time, add `startup_timeout_sec = 30` to the `[mcp_servers.sentry]` section of `~/.codex/config.toml`.

**Cursor** has no command: the server is configured with a file, see the section below.

</details>

<details>
<summary>Manual setup</summary>

For desktop apps: Claude Desktop (Code tab), the ChatGPT app with Codex, Cursor. The steps are the same everywhere: create the config file, replace `<token>` with the token from `.env`, then fully restart the app.

You still need `npm install`. If you have no terminal, ask the agent to run it right in the chat.

**Claude Desktop, Code tab**: the `.mcp.json` file in the project root.

```json
{
  "mcpServers": {
    "sentry": {
      "command": "npx",
      "args": ["-y", "@sentry/mcp-server@0.42.0", "--skills=inspect"],
      "env": { "SENTRY_ACCESS_TOKEN": "<token>" }
    }
  }
}
```

If the app asks whether to allow the server from `.mcp.json`, allow it. Claude Desktop chat does not read this file: for chat, add the same `mcpServers` section to `claude_desktop_config.json` (Settings → Developer → Edit Config). A server added there also shows up in the Code tab, so you do not need the second file.

**Codex (ChatGPT app, IDE extension)**: the `~/.codex/config.toml` file, on Windows `%USERPROFILE%\.codex\config.toml`. It lives outside the repository and is shared by all Codex clients. If the file does not exist, create it. If it does, append to the end without overwriting the rest:

```toml
[mcp_servers.sentry]
command = "npx"
args = ["-y", "@sentry/mcp-server@0.42.0", "--skills=inspect"]
startup_timeout_sec = 30

[mcp_servers.sentry.env]
SENTRY_ACCESS_TOKEN = "<token>"
```

**Cursor**: the `.cursor/mcp.json` file in the project root. The server is taken from `node_modules`, with no download:

```json
{
  "mcpServers": {
    "sentry": {
      "type": "stdio",
      "command": "node",
      "args": ["${workspaceFolder}/node_modules/@sentry/mcp-server/dist/index.js", "--skills=inspect"],
      "env": { "SENTRY_ACCESS_TOKEN": "<token>" }
    }
  }
}
```

Open Customize in the sidebar (in older versions, Settings → MCP) and enable `sentry`.

**Windows.** In the Claude and Codex configs, run `npx` via `cmd`: set `command` to `cmd`, and add `/c` and `npx` to the beginning of `args`.

**Check.** Ask the agent: “how many 500s were there in Sentry this week?”. The answer should contain numbers from Sentry.

</details>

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
| The `sentry` MCP server does not connect | Run the server command from your config directly in a terminal, with `SENTRY_ACCESS_TOKEN`, and you will see the error. `npm run doctor` checks the token and the package; `npm run setup` lets you enter the token again |
| The agent does not see `sentry` after adding it | Restart the agent and check `/mcp` (in Cursor, Customize) |
| The app cannot find `npx` or `node` | Apps not launched from a terminal often do not see `PATH` (especially with nvm). Set `command` to the full path to `node` (`which node`, on Windows `where node`), and make the first element of `args` the full path to `node_modules/@sentry/mcp-server/dist/index.js` instead of `-y` and the package name |
