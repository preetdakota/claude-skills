#!/bin/bash
# Power BI REST MCP - Setup Script (Mac / Linux)
# Usage: bash setup.sh
# After running, set your token in ~/.claude/settings.json

MCP_DIR="$HOME/.claude/powerbi-MCP-skill"
SETTINGS_FILE="$HOME/.claude/settings.json"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "Installing Power BI REST MCP server..."

# Create directory and copy server files
mkdir -p "$MCP_DIR"
cp "$SCRIPT_DIR/index.js" "$MCP_DIR/index.js"
cp "$SCRIPT_DIR/package.json" "$MCP_DIR/package.json"

# Install npm dependencies
echo "Installing dependencies..."
(cd "$MCP_DIR" && npm install --silent)

# Add MCP entry to settings.json using node
node -e "
const fs = require('fs');
const path = require('path');
const file = '$SETTINGS_FILE';
const mcpDir = '$MCP_DIR';

let settings = {};
if (fs.existsSync(file)) {
  settings = JSON.parse(fs.readFileSync(file, 'utf8'));
}
if (!settings.mcpServers) settings.mcpServers = {};

settings.mcpServers['powerbi-rest-mcp'] = {
  type: 'stdio',
  command: 'node',
  args: [path.join(mcpDir, 'index.js')],
  env: {
    POWERBI_TOKEN: 'PASTE_YOUR_TOKEN_HERE',
    POWERBI_WORKSPACE: 'Investment',
    POWERBI_DATASET: 'Investment'
  }
};

fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(settings, null, 2));
console.log('settings.json updated.');
"

echo ""
echo "Done. Next steps:"
echo "  1. Open: $SETTINGS_FILE"
echo "  2. Replace PASTE_YOUR_TOKEN_HERE with your OAuth token"
echo "  3. Update POWERBI_WORKSPACE and POWERBI_DATASET if needed"
echo "  4. Restart Claude Code"
echo ""
echo "Get a token with Azure CLI:"
echo "  az account get-access-token --resource https://analysis.windows.net/powerbi/api --query accessToken -o tsv"
