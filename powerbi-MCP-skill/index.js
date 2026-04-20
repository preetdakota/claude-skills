#!/usr/bin/env node
/**
 * Power BI REST API MCP Server
 * Runs live DAX queries against published Power BI datasets.
 *
 * Required env var:
 *   POWERBI_TOKEN          - OAuth2 Bearer token
 *
 * Optional env vars (avoids passing IDs on every call):
 *   POWERBI_WORKSPACE      - Default workspace name OR id
 *   POWERBI_DATASET        - Default dataset name OR id
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');

const BASE_URL = 'https://api.powerbi.com/v1.0/myorg';

// In-session cache so we don't re-resolve names on every call
const cache = { workspaces: null };

function getToken() {
  const token = process.env.POWERBI_TOKEN;
  if (!token) throw new Error('POWERBI_TOKEN is not set. Get a token and update settings.json.');
  return token;
}

async function pbiFetch(path, options = {}) {
  const fetch = (await import('node-fetch')).default;
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${getToken()}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json();
  if (!res.ok) {
    const msg = body?.error?.message || JSON.stringify(body);
    if (res.status === 401) throw new Error('Token expired or invalid. Refresh POWERBI_TOKEN in settings.json.');
    throw new Error(`Power BI API ${res.status}: ${msg}`);
  }
  return body;
}

// Returns true if value looks like a GUID
function isGuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

async function resolveWorkspaceId(nameOrId) {
  const val = nameOrId || process.env.POWERBI_WORKSPACE;
  if (!val) throw new Error('No workspace specified. Pass a workspace name/ID or set POWERBI_WORKSPACE.');
  if (isGuid(val)) return val;

  if (!cache.workspaces) {
    const data = await pbiFetch('/groups');
    cache.workspaces = data.value;
  }
  const match = cache.workspaces.find(ws => ws.name.toLowerCase() === val.toLowerCase());
  if (!match) throw new Error(`Workspace "${val}" not found. Check the name or use its GUID.`);
  return match.id;
}

async function resolveDatasetId(workspaceId, nameOrId) {
  const val = nameOrId || process.env.POWERBI_DATASET;
  if (!val) throw new Error('No dataset specified. Pass a dataset name/ID or set POWERBI_DATASET.');
  if (isGuid(val)) return val;

  const data = await pbiFetch(`/groups/${workspaceId}/datasets`);
  const match = data.value.find(ds => ds.name.toLowerCase() === val.toLowerCase());
  if (!match) throw new Error(`Dataset "${val}" not found in this workspace.`);
  return match.id;
}

// --- Tool implementations ---

async function listWorkspaces() {
  const data = await pbiFetch('/groups');
  return data.value.map(ws => ({ id: ws.id, name: ws.name }));
}

async function listDatasets(workspace) {
  const wid = await resolveWorkspaceId(workspace);
  const data = await pbiFetch(`/groups/${wid}/datasets`);
  return data.value.map(ds => ({ id: ds.id, name: ds.name, configuredBy: ds.configuredBy }));
}

async function executeDax(query, workspace, dataset) {
  const wid = await resolveWorkspaceId(workspace);
  const did = await resolveDatasetId(wid, dataset);
  const result = await pbiFetch(`/groups/${wid}/datasets/${did}/executeQueries`, {
    method: 'POST',
    body: JSON.stringify({ queries: [{ query }], serializerSettings: { includeNulls: true } }),
  });
  return (result.results?.[0]?.tables || []).flatMap(t => t.rows || []);
}

async function getRefreshHistory(workspace, dataset) {
  const wid = await resolveWorkspaceId(workspace);
  const did = await resolveDatasetId(wid, dataset);
  const data = await pbiFetch(`/groups/${wid}/datasets/${did}/refreshes?$top=5`);
  return (data.value || []).map(r => ({
    status: r.status,
    startTime: r.startTime,
    endTime: r.endTime,
    refreshType: r.refreshType,
  }));
}

// --- MCP server setup ---

const server = new Server(
  { name: 'powerbi-rest-mcp', version: '1.1.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'pbi_list_workspaces',
      description: 'List all Power BI workspaces the current user can access.',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'pbi_list_datasets',
      description: 'List all datasets (semantic models) in a Power BI workspace.',
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string', description: 'Workspace name or GUID. Defaults to POWERBI_WORKSPACE env var.' },
        },
      },
    },
    {
      name: 'pbi_execute_dax',
      description: 'Execute a DAX query against a live Power BI dataset and return results. Use EVALUATE syntax. Example: EVALUATE ROW("Total", [USD MM])',
      inputSchema: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'DAX query using EVALUATE syntax.' },
          workspace: { type: 'string', description: 'Workspace name or GUID. Defaults to POWERBI_WORKSPACE env var.' },
          dataset: { type: 'string', description: 'Dataset name or GUID. Defaults to POWERBI_DATASET env var.' },
        },
        required: ['query'],
      },
    },
    {
      name: 'pbi_refresh_history',
      description: 'Get the last 5 refresh history entries for a dataset (status, start/end times).',
      inputSchema: {
        type: 'object',
        properties: {
          workspace: { type: 'string', description: 'Workspace name or GUID. Defaults to POWERBI_WORKSPACE env var.' },
          dataset: { type: 'string', description: 'Dataset name or GUID. Defaults to POWERBI_DATASET env var.' },
        },
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  try {
    let result;
    if (name === 'pbi_list_workspaces') result = await listWorkspaces();
    else if (name === 'pbi_list_datasets') result = await listDatasets(args.workspace);
    else if (name === 'pbi_execute_dax') result = await executeDax(args.query, args.workspace, args.dataset);
    else if (name === 'pbi_refresh_history') result = await getRefreshHistory(args.workspace, args.dataset);
    else throw new Error(`Unknown tool: ${name}`);

    return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
  } catch (err) {
    return { content: [{ type: 'text', text: `Error: ${err.message}` }], isError: true };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
