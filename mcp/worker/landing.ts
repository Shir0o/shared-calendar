// Public landing page for the MCP Worker. Kept separate from the OAuth provider
// wiring so the copy can be unit-tested.
export function landingHtml(): string {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lattice calendar · MCP</title>
<style>
  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#0f1115; color:#e8eaf0;
         font:15px/1.6 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
  main { max-width:34rem; padding:2.5rem; }
  h1 { font-size:1.35rem; letter-spacing:-0.01em; margin:0 0 .75rem; }
  p { color:#9aa2b1; margin:0 0 .75rem; }
  code { background:#1a1d24; padding:.1rem .35rem; border-radius:4px; font-size:.85em; }
</style>
</head>
<body><main>
  <h1>Lattice calendar · MCP server</h1>
  <p>This endpoint exposes the team calendar to Claude over the Model Context Protocol.</p>
  <p>Connect it from Claude with the URL <code>/mcp</code>. You will be asked for the team password.
     The connected assistant can read every event and create, edit, or delete any event — more than a
     team member can do in the app — and each change is written to the audit log. Access lasts 30 days
     unless the calendar owner revokes it.</p>
</main></body></html>`;
}
