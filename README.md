# Dakota Analytics — Claude Code Skills

Shared Claude Code skills and MCP servers for the Dakota Analytics team.

---

## Skills (Schema / Offline Analysis)

Skills load automatically into every Claude Code session after install.

| Skill | Description |
|---|---|
| `pbip-query` | Analyze, document, and audit Power BI semantic models (PBIP/TMDL format) |

### Install Skills

**Mac / Linux**
```bash
mkdir -p ~/.claude/skills
curl -o ~/.claude/skills/pbip-query.md \
  https://raw.githubusercontent.com/PreetKhaturia/claude-skills/main/pbip-query.md
```

**Windows (PowerShell)**
```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.claude\skills"
Invoke-WebRequest `
  -Uri "https://raw.githubusercontent.com/DakotaApps/claude-skills/main/pbip-query.md" `
  -OutFile "$env:USERPROFILE\.claude\skills\pbip-query.md"
```

After running, restart Claude Code — the skill loads automatically in every session.

**Windows — clone MCP server**
```powershell
git clone https://github.com/PreetKhaturia/claude-skills.git
```

---

## MCP Servers (Live Data)

MCP servers connect Claude to live Power BI data. Each person installs once and sets their own OAuth token.

| Server | Description |
|---|---|
| `powerbi-rest-mcp` | Run live DAX queries against any published Power BI dataset |

### Install: Power BI REST MCP

**What it gives you:** Ask Claude questions like "What is total USD MM for 2024?" and get live numbers from the published Investment model (or any other dataset you point it at).

**Requirements:** Node.js 18+, an OAuth token for Power BI

#### Windows (PowerShell)

```powershell
# 1. Clone the repo (or just download the powerbi-rest-mcp folder)
git clone https://github.com/PreetKhaturia/claude-skills.git
cd claude-skills\powerbi-rest-mcp

# 2. Run setup
.\setup.ps1

# 3. Get your token (requires Azure CLI)
az account get-access-token `
  --resource https://analysis.windows.net/powerbi/api `
  --query accessToken -o tsv

# 4. Paste the token into ~/.claude/settings.json under POWERBI_TOKEN
# 5. Restart Claude Code
```

#### Mac / Linux

```bash
# 1. Clone the repo
git clone https://github.com/PreetKhaturia/claude-skills.git
cd claude-skills/powerbi-rest-mcp

# 2. Run setup
bash setup.sh

# 3. Get your token (requires Azure CLI)
az account get-access-token \
  --resource https://analysis.windows.net/powerbi/api \
  --query accessToken -o tsv

# 4. Paste the token into ~/.claude/settings.json under POWERBI_TOKEN
# 5. Restart Claude Code
```

### Configuring the MCP Server

After setup, `~/.claude/settings.json` will contain:

```json
"powerbi-rest-mcp": {
  "type": "stdio",
  "command": "node",
  "args": ["~/.claude/powerbi-rest-mcp/index.js"],
  "env": {
    "POWERBI_TOKEN": "PASTE_YOUR_TOKEN_HERE",
    "POWERBI_WORKSPACE": "Investment",
    "POWERBI_DATASET": "Investment"
  }
}
```

- Set `POWERBI_WORKSPACE` and `POWERBI_DATASET` to any workspace/dataset name you want as the default.
- You can use workspace/dataset names (not just GUIDs) — the server resolves them automatically.
- Tokens expire after ~1 hour. Refresh with the `az` command above and update `settings.json`.

### Available Tools (via Claude)

| Tool | What to ask Claude |
|---|---|
| `pbi_list_workspaces` | "List all my Power BI workspaces" |
| `pbi_list_datasets` | "What datasets are in the Investment workspace?" |
| `pbi_execute_dax` | "What is total USD MM for 2024?" |
| `pbi_refresh_history` | "When was the Investment model last refreshed?" |

---

## Contributing

### Adding a New Skill
1. Create a `.md` file following the SKILL.md format
2. Add it to the Skills table above
3. Open a PR

### Adding a New MCP Server
1. Create a folder under `mcp-servers/` with `index.js`, `package.json`, `setup.ps1`, `setup.sh`
2. Add it to the MCP Servers table above
3. Open a PR

### Updating an Existing Item
Edit the file and open a PR. Team members re-run the setup command to get the latest version.
