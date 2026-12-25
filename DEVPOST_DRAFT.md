# Devpost submission draft — PeerProof

Draft tayyar hai, submit January mein hoga jab site live hogi. Jo cheez abhi
verify nahi (live URL, video, runtime integration) woh placeholder mein saaf
likhi hai — submit se pehle woh bhar kar dobara parhna hai, jhoota claim
nahi jayega.

## Title

PeerProof

## Tagline

Check an agent before you trust it — a browser trust report for any agentic website, before you connect.

## Description (Devpost "About the project")

### Inspiration

The open agentic web asks my agent to discover and work with agents it has
never met. That is the exciting part, and also the scary part. Before my
agent connects to a stranger's agent I want answers to simple questions: who
is this, what can it do, will it ask me before it books or buys something,
where does my model key go, and what private context might leak to it?

The published files already answer most of that — the agent manifest, the
network definition, the peer policy, the instructions. But nobody reads raw
JSON before connecting. PeerProof reads it for you, in your browser, and
shows its work.

### What it does

PeerProof is itself an agentic website. Paste the address of another agentic
website and, after a consent card naming the origin it will contact, it
fetches that site's public `agent-manifest.json` and network file and runs
fourteen deterministic checks locally: manifest shape, front agent,
network structure (duplicate names, dangling references, delegation
cycles), bounded execution, described capabilities, invocation schema,
grounding rules, risky instruction phrases, peer policy, key safety,
confirmation before write actions, private-context deny-by-default, sample
queries, and HTTPS.

You get a score out of 100, a verdict — Connect, Caution, or Do not
connect — and the reason behind every single check. No model key is needed
for the report, so the value shows up in the first minute.

If you still want to talk to the peer, "Ask this peer" runs its front
agent's published instructions on your own model key and router. Your key is
sent only to your router, never to the peer site, and asking is text-only:
PeerProof does not execute the peer's site actions, so a question can never
book, buy or change anything.

Two sample peers are bundled for contrast: Sunrise Clinic, a careful site
that scores 100/100 (Connect), and Mega Deals, a deliberately risky shop —
open peer policy, orders without confirmation — that scores 67/100
(Caution) with three failed checks. PeerProof's own published files pass
its own checker at 100/100, and other agents can call PeerProof's
`peerproof` network to run the same check themselves. It is a tool that
helps agents find and trust each other, and it lives on the same web it
checks.

### How we built it

Plain static files and browser JavaScript — no build step, no server, no
accounts. The trust checker is deterministic code, not a model, so scores
are reproducible and the report works before any key is configured. The
agent network (`peerproof_guide` with `discovery_specialist` and
`risk_specialist`) is published as a portable JSON capability file with a
closed peer policy and deny-by-default private context; it reaches the
checker through three read-only site actions, so the model explains reports
but never invents a score. Inference is bring-your-own-key (Otari by
default): the key stays in page memory and only ever goes to the visitor's
chosen router over HTTPS.

[January update before submit: official browser runtime integration,
public site URL, and any live third-party site checked. Only claim what is
verified then.]

### Challenges we ran into

Deciding what "trust" can honestly mean from published files alone. A score
is evidence, not a guarantee, and the report says so. Small details
mattered: "without confirmation" must not count as requiring confirmation;
a named network must be judged as itself, never silently swapped for the
first manifest entry; a duplicate agent name must not hide a delegation
cycle. Each of those is now a test. CORS is the other honest limit: a peer
that does not serve its files cross-origin cannot be checked from the
browser, and PeerProof fails with a clear error instead of guessing.

### Accomplishments that we're proud of

The checker, consent flow, BYOK ask-peer and both sample peers work today
with 21 automated tests, including the real checker reading the sample
peers over HTTP and a mock-router test proving the visitor's key goes only
to the router, never to the peer and never inside the prompt. PeerProof
passes its own trust check — and that is a test in the repo, not a slogan.

### What we learned

Trust on the agentic web is mostly legibility. The spec already makes
agents publish who they are and what they may do; the missing piece is a
human-readable verdict at the moment of connection, with reasons a person
can argue with.

### What's next

Finish integrating the official browser runtime so the full multi-agent
network runs in the page with delegation and consent-gated peer loading,
publish the site, and check real third-party agentic sites as they appear.
Longer term: signed manifests and reputation signals, so a verdict can rest
on identity as well as on published behaviour.

## Built with

javascript, html, css, json, neuro-san agent network format, otari
(bring-your-own-key router), github pages [confirm at submit], node test
runner

## Try it out / links (submit ke waqt bharna hai)

- Live site: [PUBLIC URL — January, GitHub Pages plan]
- Code: [PUBLIC REPO URL]
- Demo video: [YOUTUBE URL — under 2 minutes, entrant's own voice]

## Submission form fields checklist

- Site URL (public, free, stays up through judging to 18 Jan 2027 and a week beyond)
- Text description: upar wala draft, January ki asal haalat ke mutabiq update karke
- Screenshots: home, consent card, Mega Deals caution report, Sunrise Clinic
  connect report, ask-peer jawab (kam az kam 1 lazmi, 4-5 behtar)
- Demo video: YouTube public, 2:00 se kam, user ki apni awaaz
- Otari use ho to: Otari account email + ek problem/feedback line
  (draft: "Browser CORS errors from routers are hard to tell apart from
  auth errors; a clearer error surface would help BYOK sites." — sirf tab
  likhna jab asal mein ye masla pesh aaya ho, warna asal masla likhna hai)
- Community tool note: PeerProof khud ek community trust tool hai, doosre
  agents isay call kar sakte hain — description mein ye line maujood hai
