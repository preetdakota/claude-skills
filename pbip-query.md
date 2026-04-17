---
name: pbip-query
description: >
  Analyze, document, and audit Power BI semantic models stored in PBIP/TMDL format.
  Use this skill whenever the user asks anything about a Power BI semantic model,
  PBIP files, TMDL files, DAX measures, relationships, naming conventions, or model
  documentation. Triggers include: "analyze my model", "document the semantic model",
  "find empty measures", "audit naming", "list relationships", "which measures depend on X",
  "explain this measure", "generate documentation", "what tables are in the model",
  "explain the cash flow", "which tables have RLS", or any question about a .pbip,
  .tmdl, or SemanticModel folder.
  The default model path is C:\Users\PreetKhaturia\powerbi-sample\src\Investment.SemanticModel\definition
  unless the user specifies otherwise.
---

# PBIP Query Skill

Analyze, document, and audit Power BI semantic models stored in PBIP (Power BI Project)
format. The model definition lives as plain-text TMDL files on disk — read them directly
with Bash/Read tools and answer questions from their content.

No MCP server or internet connection required — everything is read from the local filesystem.

---

## Default Model Path

```
C:\Users\PreetKhaturia\powerbi-sample\src\Investment.SemanticModel\definition
```

On the filesystem:
```
~/powerbi-sample/src/Investment.SemanticModel/definition
```

Use this path unless the user specifies a different one.

---

## TMDL File Structure

```
definition/
├── model.tmdl          - Model metadata, table refs, roles, perspectives
├── relationships.tmdl  - All table relationships (from/to, active/inactive)
├── dataSources.tmdl    - Source server, database, auth method
├── expressions.tmdl    - Query parameters (date ranges, environments, etc.)
├── database.tmdl       - Compatibility level
├── roles/              - RLS role definitions and DAX filters (if any)
├── cultures/           - Localization
└── tables/             - One .tmdl file per table
```

Each table file contains measures, columns, hierarchies, and the M query partition.

---

## Reading the Model

Read files relevant to the question. Use parallel reads where possible:

```bash
# List all tables
ls ~/powerbi-sample/src/Investment.SemanticModel/definition/tables/

# Read a specific file
cat ~/powerbi-sample/src/Investment.SemanticModel/definition/relationships.tmdl

# Search across all tables
grep -rn "pattern" ~/powerbi-sample/src/Investment.SemanticModel/definition/tables/
```

For large files (Investment Measures is 500KB+), use targeted grep rather than
reading the full file unless you need complete DAX.

---

## Query Types

### Documentation
Generate comprehensive markdown covering:
- Model overview and data source
- Table inventory (fact vs dimension, purpose)
- All relationships with from/to columns and active/inactive
- Measures grouped by category with descriptions
- RLS roles and DAX filters (if any)
- Parameters/expressions

Save output to a `.md` file in the model's parent directory and tell the user the path.

### Empty Measures
In TMDL, a truly empty measure has no `=` sign at all:

```tmdl
// TRULY EMPTY — no = sign
measure CIVI
    displayFolder: Ratios\Table Headers
    lineageTag: abc123

// NOT EMPTY — DAX is on the next line
measure 'Oil Volume YTD' =
        TOTALYTD([Oil Volume], 'Date Activity'[Activity Full Date])

// NOT EMPTY — multiline DAX in backtick block
measure 'USD Base' = ```
        CALCULATE(...)
        ```
```

Find empty measures with Node.js:

```bash
node -e "
const fs = require('fs'), path = require('path');
const dir = process.env.HOME + '/powerbi-sample/src/Investment.SemanticModel/definition/tables';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.tmdl'));
files.forEach(fname => {
  const lines = fs.readFileSync(path.join(dir, fname), 'utf8').split('\n');
  lines.forEach(line => {
    if (/^\s+measure\s+/.test(line) && !line.includes('=')) {
      console.log(fname.replace('.tmdl','') + ': ' + line.trim());
    }
  });
});
"
```

### Relationships
Read `relationships.tmdl` and present as a table:
- From table + column -> To table + column
- Active or inactive flag
- Explain inactive ones (usually role-playing dimensions)

### Naming Audit
Check for:
- Mixed casing styles (snake_case fact columns vs Title Case dimension columns)
- Measure naming pattern inconsistencies (PMTD vs PMYTD, BOE vs Boe)
- Sign-flip suffix inconsistency (+ vs (+))
- Currency suffix inconsistency (($) on some measures, not others)
- Lowercase measure names
- Placeholder columns (Measure1, Measure2, etc.)

### RLS / Security
Check `model.tmdl` for `ref role` entries and the `roles/` directory for
`tablePermission` and `rowFilter` DAX. If neither exists, the model has no RLS.

### Measure Dependencies
Trace what references a given measure or column:

```bash
grep -rn "\[MeasureName\]" ~/powerbi-sample/src/Investment.SemanticModel/definition/tables/
```

### Free-Form Questions
For any other question, read the relevant files and answer directly.
Examples: explain a DAX measure, find tables connected to a dimension,
list available slicers, explain the data source setup.

---

## Output Format

- Use markdown tables for lists of measures, columns, relationships
- Use code blocks for DAX expressions
- Group related items under headers
- For documentation, save to a file AND summarise key findings in chat
- Lead with the answer, add detail below

---

## Key Facts About the Investment Model

- Primary measures table: Investment Measures (~991 measures, 500KB+)
- Fact tables use snake_case columns; dimension tables use Title Case
- Two date dimensions: Date Activity and Date Accounting — both active simultaneously
- No RLS configured — access control is enforced at Azure Synapse level
- Data source: Azure Synapse (dakotasynapseworkspace.sql.azuresynapse.net, OAuth2)
- Time intelligence follows: [Measure] - YTD/QTD/MTD/ITD/PYTD/PQTD/PMTD/LYITD
- Sign-flipped display measures use + suffix (e.g., USD MM +)
