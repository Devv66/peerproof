# .json capability files — spec notes

Source: MVP spec Profile 0.3 (docs/worldwide_agentic_web_mvp_spec.md) + repo ke examples/templates.
Build ke waqt repo dobara check karna hai, spec evolve ho rahi hai.

## Lazmi public files (spec section 3.3)

| File | Kya hai | Hosting |
|---|---|---|
| `agent-manifest.json` | Site ke networks ki index: har network ka name, front_man, hocon (network file ka path/URL), description, sample_queries; site-level llm_router, peer policy, actions, theme waghera | Public GET, CORS enabled |
| `<network>.network.json` | Resolved, data-only agent network (Neuro SAN data model, JSON serialization). Includes/substitutions expanded, koi local path nahi | Manifest mein declared path par public GET, cross-origin ho to CORS |
| `links.json` | Peer-network link map: symbolic naam -> asal peer network URL | Public GET |

Optional: `.well-known/agent-card.json` (A2A) — is version ka loader isay consume nahi karta,
conformance ke liye lazmi nahi. Coded-tool bundle bhi optional hai, hum nahi use karenge.

## Peer URL ka convention (section 3.2)

Peer network URL ka aakhri hissa network ka naam hota hai, us se pehle wala hissa site base:
`https://peer.example/agents/transit` -> manifest `https://peer.example/agents/agent-manifest.json`
mein `transit` naam ki exact entry. Exact match na mile to fail, doosra network nahi uthana.
Production mein HTTPS lazmi, loopback par HTTP chalega.

## agent-manifest.json — hamari shape

Repo template/example wali hi shape rakhi hai taake automated conformance filter aur
reference runtime dono khush rahen:

- `brand`, `networks[]` (name, front_man, hocon, description, tags, sample_queries)
- `llm_router`: base_url + byok_router (default Otari `https://api.otari.ai/api/v1`),
  mock false. Koi key kabhi manifest mein nahi.
- `allowed_peers[]` + `peer_policy` (mode closed, deny_origins, note)
- `agent_mcp` (static bundle: available false, wajah likhi hui)
- `theme`, `linking` (exports/imports), `deployment` (static, direct_byok true)
- `actions`: version, module (`./site-actions.js`), bridge, agentTools[] ke naam

## Network .json — hamari shape

- `metadata`: description + sample_queries
- `llm_config.model_name`: default model hint (caller ka router/model jeet-ta hai)
- `max_steps`: bounded execution (12)
- `commondefs.replacement_strings`: grounding rules waghera, `{placeholder}` se istemal
- `tools[]`: har agent — name, function.description, function.parameters (JSON Schema,
  aam tor par ek `request` string), instructions, tools[] (jin agents/actions/peers ko
  call kar sakta hai). Site actions `website_<action>` naam se, aur un ke toolbox entries
  alag se tools[] mein.
- Private context (sly_data): deny-by-default; jo field aage jaye wo naam se allow ho.
  Hamare network mein koi private field peer ko nahi jata.
- Instructions public hain by design — koi secret, key, ya private baat in mein kabhi nahi.

## Hosting / CORS

- Public artifacts par `Access-Control-Allow-Origin: *` taake doosri sites ke browser parh saken.
- Plan: GitHub Pages (zero cost, HTTPS). Deploy ke baad asal mein verify karna hai ke
  manifest/network cross-origin fetch ho rahe hain — claim tab hi jab test pass ho.
- Public artifact requests mein caller ki private credentials kabhi nahi bhejna.
