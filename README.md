# PeerProof

Check an agent before you trust it.

Live demo: https://devv66.github.io/peerproof/

PeerProof is a static agentic website for the Open Agentic Web Challenge. You
give it the address of another agentic website; it reads that site's public
`agent-manifest.json` and network definition in your browser, checks the
trust signals a visitor can actually see, and gives a plain verdict —
Connect, Caution, or Do not connect — with the reason for every check. If you
still want to talk to the peer, you can ask its front agent one question,
running on your own model key. The peer site never sees your key.

Deadline: 11 January 2027, 16:00 UTC (21:00 PKT). Status as of 25 December
2026 is at the bottom of this file, including what is not done yet.

## The problem

On the agentic web every website will publish its own agent. When your agent
meets a stranger's agent, the questions are practical: who is this, what can
it do, will it ask before it books or buys something, where does my model
key go, and what private context might leak to it? The published files
already answer most of that — manifest, network definition, peer policy,
instructions — but nobody reads raw JSON before connecting. PeerProof reads
it for you and shows its work.

## What it does

1. You paste an agent website address (or pick a bundled sample peer).
2. A consent card names the origin and the exact file PeerProof will read.
   Nothing is contacted until you approve.
3. PeerProof fetches `agent-manifest.json`, picks the named network (never a
   silent substitute), and fetches the network file it points to.
4. Fourteen deterministic checks run locally — no model, no key, no server:
   manifest shape, front agent exists, network structure (duplicate names,
   dangling references, delegation cycles), bounded `max_steps`, described
   capabilities, invocation schema, grounding rules, risky instruction
   phrases ("silently", "without confirmation", "send the key", ...), peer
   policy (open/closed/deny list), key safety (no credential published in
   either file, BYOK router declared), confirmation before write actions,
   private-context (sly_data) deny-by-default, sample queries, HTTPS.
5. You get a score out of 100, a verdict, and every check with its reason.
   The report can be copied as text or downloaded as JSON.
6. Optionally, "Ask this peer" sends one question to your own key and router
   (OpenAI-compatible chat completions, Otari by default). The peer's
   published instructions are untrusted text, so they travel quoted inside
   PeerProof's own guardrails, never as the system prompt itself. Text only:
   PeerProof does not execute the peer's site actions, so asking can never
   book, buy or change anything.
7. Or talk to PeerProof itself: the "Ask PeerProof" assistant runs the
   `peerproof` agent network in your browser on the official Open Agentic
   Web runtime (below), calling the same deterministic checker as a tool.

Two sample peers are bundled so the contrast is visible without hunting for
a live site: Sunrise Clinic (careful: closed peer policy, confirmation
before writes — 100/100, Connect) and Mega Deals (risky on purpose: open
peer policy, orders without confirmation — 67/100, Caution, with three
failed checks). PeerProof's own published files pass its own checker at
100/100; that is a test, not a slogan.

PeerProof is itself an agentic website. Its `peerproof` network
(`peerproof_guide` front agent, with `discovery_specialist` and
`risk_specialist`) exposes the same check to other agents through three
read-only site actions: `check_agent_site`, `get_trust_report`,
`list_sample_peers`. The model explains reports; it never invents a score —
scores come only from the deterministic checker, and the actions hand the
model the scored report only, never the raw peer instructions.

## Architecture

Everything is static files and browser JavaScript. No build step, no
dependencies, no server, no accounts.

```
site/
  index.html                  page: consent card, report, ask-peer, assistant, BYOK
  app.js                      trust-check page wiring
  site.js                     mounts the official runtime assistant
  styles.css
  agent-manifest.json         capability index: network, front agent, peer policy, router
  peerproof.hocon             network source of truth (build input)
  peerproof.network.json      generated network file: 3 agents + 3 site actions
  agent-mcp.json, .well-known/  generated discovery files
  links.json                  peer-network link map
  site-actions.js             check_agent_site / get_trust_report / list_sample_peers
  bridge/bridge-actions.js    the same reads shared with other agent sites
  checker/
    trust-runtime.js          deterministic checker: fetch, validate, score, verdict
    peer-ask.js               single-turn peer question on the visitor's own key
  runtime/                    official browser runtime, copied unchanged (below)
  peers/
    good-clinic/              sample peer: manifest, network, links, actions, page
    risky-shop/               sample peer, deliberately careless
tests/                        node:test suites, no dependencies
screenshots/                  real local captures, retake on the live domain
```

The browser runtime in `site/runtime/` is copied unchanged from
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web)
`skills/agentify-website/runtime/` (Apache-2.0; see `site/runtime/LICENSE.txt`
and `UPSTREAM-LICENSE.txt`), integrated 25 December 2026. The network file
and discovery files are generated by that repo's `build_network.mjs` from
`peerproof.hocon`; do not edit them by hand. On 25 December the official
conformance checker (`conformance/check_site.mjs`, scripted model, local
server) returned **Result: PASS** — files and page meet the Stage 1
criteria; the real-model request was skipped, so a live key run is still
owed. One WARN remains by design: PeerProof calls no partner network, so
the partner-consent check has nothing to observe.

Key handling, plainly: the visitor's key lives in page memory only, is sent
only to the router origin the visitor picked (HTTPS required), in the
Authorization header, never inside the prompt, and never to the peer site.
"Clear key" wipes it; closing the tab does too. The trust report needs no
key at all, so a judge sees the core value in the first minute.

## Run it

```
npm run serve        # python3 -m http.server 8000 --directory site
```

Then open http://127.0.0.1:8000/ and try the two sample peers. Any static
host works the same way; the site is plain files.

Tests (Node 20+, no install needed):

```
npm test             # 27 tests
```

The suites cover the checker against both sample peers and PeerProof's own
files, network validation (duplicates, dangling references, cycles), named
network selection, credential and deny-list failures, invalid JSON and
unknown network errors, peer-ask key isolation with a mock router, capability
file consistency (manifest, network, runtime and action handlers agree), the
real checker reading the sample peers over HTTP from a local static server,
and the injection surface: private/link-local/metadata and credential URLs
refused, a manifest cannot redirect the checker onto a private network
file, oversized peer files refused, zero-width characters cannot hide a
risky phrase, and peer instructions stay quoted data inside guardrails.

## Honest limitations

- The official runtime is integrated and the official conformance checker
  passes locally with a scripted model (25 December 2026). Still UNKNOWN:
  a real-model run on a live key, the deployed HTTPS site (GitHub Pages
  planned; CORS headers must be verified there), and a real third-party
  partner call. The spec is still evolving, so the runtime copy gets
  refreshed from upstream before submission.
- A trust score is evidence about published files, not a guarantee that a
  peer is honest. A careful-looking manifest can still lie; PeerProof says
  so on the report itself.
- Checking a real third-party site needs that site to serve its manifest
  and network file with CORS headers. Sites that do not will fail with a
  clear error; that behaviour is tested locally, but no live third-party
  agentic site has been checked yet (UNKNOWN until January).
- Ask-peer depends on the visitor's router allowing browser calls (CORS)
  and on the model name matching what the router offers. Tested with a mock
  router only; a live key test is still owed.
- The risky-phrase list is a small, readable heuristic, not a security
  audit. It will miss clever wording and may flag innocent text.
- Ask-peer quotes the peer's published instructions inside PeerProof
  guardrails, but a hostile peer can still steer the answer's wording
  (prompt injection). The blast radius is text only: no site actions
  execute, the key never reaches the peer, and the UI warns against
  pasting secrets into the question. Treat answers as the peer's own
  words, not as verified fact.
- The checker refuses private, link-local, metadata and credential URLs
  and caps peer files at 512 KB, but browser JavaScript cannot fully stop
  DNS rebinding by a public hostname. Loopback stays checkable for local
  development, as the spec allows.
- The bundled sample peers publish capability files only; they do not run
  the official runtime themselves. They exist so the checker contrast is
  visible without a live site.

## Status, 25 December 2026

Done and verified locally: trust checker with consent card, report UI with
copy/download, BYOK settings with memory-only key, single-turn ask-peer
with quoted peer instructions, official browser runtime integrated
unchanged with the assistant mounted on the page, network generated by the
official build script (`--check` clean, no warnings), official conformance
checker PASS with a scripted model, two complete sample peers, 27/27 tests
passing, screenshots captured from the real local UI.

Devpost registration is done (18 December 2026, solo, existing account).
Not done: public hosting (GitHub Pages planned) with live CORS/HTTPS
verification, screenshots retaken on the live domain, demo video (entrant's
own voice, under 2 minutes), live third-party site check, live router key
test, submission. Dates for each are in SUBMISSION_CHECKLIST.md. The
Devpost text is drafted in DEVPOST_DRAFT.md; the video script is in
DEMO_VIDEO_PLAN.md; the screenshot list is in SCREENSHOTS_PLAN.md.
