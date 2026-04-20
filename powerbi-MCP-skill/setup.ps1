# Power BI REST MCP - Setup Script (Windows PowerShell)
# Usage: .\setup.ps1
# After running, set your token in ~/.claude/settings.json

$McpDir = "$env:USERPROFILE\.claude\powerbi-MCP-skill"
$SettingsFile = "$env:USERPROFILE\.claude\settings.json"

Write-Host "Installing Power BI REST MCP server..."

# Create directory and copy server files
New-Item -ItemType Directory -Force -Path $McpDir | Out-Null
Copy-Item -Force "$PSScriptRoot\index.js" "$McpDir\index.js"
Copy-Item -Force "$PSScriptRoot\package.json" "$McpDir\package.json"

# Install npm dependencies
Write-Host "Installing dependencies..."
Push-Location $McpDir
npm install --silent
Pop-Location

# Read existing settings.json or create empty structure
if (Test-Path $SettingsFile) {
    $settings = Get-Content $SettingsFile -Raw | ConvertFrom-Json
} else {
    $settings = [PSCustomObject]@{ mcpServers = [PSCustomObject]@{} }
}

if (-not $settings.mcpServers) {
    $settings | Add-Member -NotePropertyName mcpServers -NotePropertyValue ([PSCustomObject]@{})
}

# Add powerbi-rest-mcp entry
$mcpEntry = [PSCustomObject]@{
    type    = "stdio"
    command = "node"
    args    = @("$McpDir\index.js")
    env     = [PSCustomObject]@{
        POWERBI_TOKEN     = "PASTE_YOUR_TOKEN_HERE"
        POWERBI_WORKSPACE = "Investment"
        POWERBI_DATASET   = "Investment"
    }
}

$settings.mcpServers | Add-Member -NotePropertyName "powerbi-rest-mcp" -NotePropertyValue $mcpEntry -Force

# Write updated settings
$settings | ConvertTo-Json -Depth 10 | Set-Content $SettingsFile -Encoding UTF8

Write-Host ""
Write-Host "Done. Next steps:"
Write-Host "  1. Open: $SettingsFile"
Write-Host "  2. Replace PASTE_YOUR_TOKEN_HERE with your OAuth token"
Write-Host "  3. Update POWERBI_WORKSPACE and POWERBI_DATASET if needed"
Write-Host "  4. Restart Claude Code"
Write-Host ""
Write-Host "Get a token in PowerShell:"
Write-Host "  az account get-access-token --resource https://analysis.windows.net/powerbi/api --query accessToken -o tsv"
