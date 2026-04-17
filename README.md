# Dakota Analytics — Claude Code Skills

Shared Claude Code skills for the Dakota Analytics team.

## Skills

| Skill | Description |
|---|---|
| `pbip-query` | Analyze, document, and audit Power BI semantic models (PBIP/TMDL format) |

## Install All Skills (Run Once)

### Mac / Linux
```bash
mkdir -p ~/.claude/skills
curl -o ~/.claude/skills/pbip-query.md \
  https://raw.githubusercontent.com/DakotaApps/claude-skills/main/pbip-query.md
```

### Windows (PowerShell)
```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.claude\skills"
Invoke-WebRequest `
  -Uri "https://raw.githubusercontent.com/DakotaApps/claude-skills/main/pbip-query.md" `
  -OutFile "$env:USERPROFILE\.claude\skills\pbip-query.md"
```

After running, restart Claude Code — the skill loads automatically in every session.

## Adding New Skills

1. Create a new `.md` file in this repo following the SKILL.md format
2. Add it to the table above
3. Update the install instructions
4. Open a PR

## Updating an Existing Skill

Edit the `.md` file and open a PR. Team members re-run the install command to get the latest version.
